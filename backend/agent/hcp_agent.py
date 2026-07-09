import os
import json
from datetime import datetime
from typing import Annotated, Optional, TypedDict, List, Dict, Any
from langchain_core.messages import SystemMessage, ToolMessage, AIMessage, BaseMessage
from langchain_core.tools import tool
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

# ----------------------------------------------------------------------
# 1. State Definition
# ----------------------------------------------------------------------
class AgentState(TypedDict):
    messages: Annotated[list, add_messages]
    extracted_data: Optional[dict]
    action_taken: Optional[str]

# ----------------------------------------------------------------------
# 2. Tool Definitions
# ----------------------------------------------------------------------
@tool
def log_interaction_tool(
    hcp_name: str,
    interaction_type: str,
    date: str,
    time: str,
    topics_discussed: str,
    sentiment: str = "Neutral",
    outcomes: str = "",
    follow_up_actions: str = "",
    attendees: str = "",
    materials_shared: str = "",
    samples_distributed: str = ""
) -> str:
    """Log a new HCP interaction. Extracts all interaction details from the conversation. Returns structured data for DB insert."""
    return json.dumps({
        "action": "log_interaction",
        "data": {
            "hcp_name": hcp_name,
            "interaction_type": interaction_type,
            "date": date,
            "time": time,
            "topics_discussed": topics_discussed,
            "sentiment": sentiment,
            "outcomes": outcomes,
            "follow_up_actions": follow_up_actions,
            "attendees": attendees,
            "materials_shared": materials_shared,
            "samples_distributed": samples_distributed
        }
    })

@tool
def edit_interaction_tool(
    interaction_id: Any,
    field: str,
    new_value: str
) -> str:
    """Edit a specific field of an existing HCP interaction. Valid fields: hcp_name, interaction_type, date, time, topics_discussed, sentiment, outcomes, follow_up_actions, materials_shared, samples_distributed."""
    return json.dumps({
        "action": "edit_interaction",
        "data": {
            "interaction_id": interaction_id,
            "field": field,
            "new_value": new_value
        }
    })

@tool
def summarize_interaction_tool(
    hcp_name: str,
    interaction_type: str,
    topics_discussed: str,
    outcomes: str
) -> str:
    """Generate a concise professional summary of the HCP interaction for CRM records and reporting purposes."""
    return json.dumps({
        "action": "summarize_interaction",
        "data": {
            "hcp_name": hcp_name,
            "interaction_type": interaction_type,
            "topics_discussed": topics_discussed,
            "outcomes": outcomes
        }
    })

@tool
def get_follow_up_suggestions_tool(
    hcp_name: str,
    topics_discussed: str,
    sentiment: str,
    outcomes: str
) -> str:
    """Generate 3–5 specific, actionable follow-up suggestions for the sales rep based on interaction context, HCP profile, and sentiment."""
    return json.dumps({
        "action": "get_follow_up_suggestions",
        "data": {
            "hcp_name": hcp_name,
            "topics_discussed": topics_discussed,
            "sentiment": sentiment,
            "outcomes": outcomes
        }
    })

@tool
def analyze_hcp_sentiment_tool(
    hcp_name: str,
    interaction_description: str
) -> str:
    """Analyze HCP sentiment and engagement level. Returns sentiment classification (positive/neutral/negative), engagement score, key concerns raised, and recommended approach for future visits."""
    return json.dumps({
        "action": "analyze_hcp_sentiment",
        "data": {
            "hcp_name": hcp_name,
            "interaction_description": interaction_description
        }
    })

# ----------------------------------------------------------------------
# 3. Agent Builder and Parser
# ----------------------------------------------------------------------
def build_agent(groq_api_key: str):
    # Set the environment variable for langchain-groq internally
    os.environ["GROQ_API_KEY"] = groq_api_key
    
    # Initialize both primary and fallback models
    llm_primary = ChatGroq(
        model="llama-3.3-70b-versatile",
        temperature=0.3,
        max_tokens=4096
    )
    llm_fallback = ChatGroq(
        model="llama-3.1-8b-instant",
        temperature=0.3,
        max_tokens=4096
    )
        
    tools = [
        log_interaction_tool,
        edit_interaction_tool,
        summarize_interaction_tool,
        get_follow_up_suggestions_tool,
        analyze_hcp_sentiment_tool
    ]
    
    primary_with_tools = llm_primary.bind_tools(tools)
    fallback_with_tools = llm_fallback.bind_tools(tools)
    
    def call_model(state: AgentState):
        today = datetime.now().strftime("%d-%m-%Y")
        sys_msg = SystemMessage(
            content=(
                "You are an intelligent CRM assistant for life sciences field reps. "
                "Extract interaction details and call the appropriate tool. "
                f"Today is {today}. Use DD-MM-YYYY date format. "
                "Infer sentiment from context when not explicitly stated (choose from: Positive, Neutral, Negative). "
                "If the user wants to log, record, or track a new interaction, invoke `log_interaction_tool` with all extracted fields. "
                "If the user specifies edits to a field, invoke `edit_interaction_tool`. "
                "If the user asks for suggestions, invoke `get_follow_up_suggestions_tool`. "
                "If the user asks for sentiment analysis or a summary, invoke the corresponding tool."
            )
        )
        
        try:
            # 1. Attempt using the primary model (70B)
            response = primary_with_tools.invoke([sys_msg] + state["messages"])
        except Exception as primary_error:
            # 2. Fall back to secondary model (8B) if rate-limited or deprecated
            print(f"Primary model call failed (falling back to Llama-3.1-8B): {primary_error}")
            response = fallback_with_tools.invoke([sys_msg] + state["messages"])
            
        return {"messages": [response]}
        
    tool_node = ToolNode(tools)
    
    def should_continue(state: AgentState):
        last_message = state["messages"][-1]
        if hasattr(last_message, "tool_calls") and last_message.tool_calls:
            return "tools"
        return END
        
    workflow = StateGraph(AgentState)
    workflow.add_node("agent", call_model)
    workflow.add_node("tools", tool_node)
    
    workflow.set_entry_point("agent")
    workflow.add_conditional_edges(
        "agent",
        should_continue,
        {
            "tools": "tools",
            END: END
        }
    )
    workflow.add_edge("tools", "agent")
    
    return workflow.compile()

def parse_tool_results(messages: List[BaseMessage]) -> Dict[str, Any]:
    action = None
    extracted_data = None
    text_response = ""
    
    # Process messages to find any tool execution content
    for msg in reversed(messages):
        if isinstance(msg, ToolMessage):
            try:
                result = json.loads(msg.content)
                if isinstance(result, dict) and "action" in result:
                    action = result.get("action")
                    extracted_data = result.get("data")
                    break
            except Exception:
                pass
                
    # Find the latest text response from AIMessage
    for msg in reversed(messages):
        if isinstance(msg, AIMessage) and msg.content:
            text_response = msg.content
            break
            
    # Default message rendering if tool call occurred but no custom text response was generated
    if action and not text_response:
        if action == "log_interaction":
            hcp = extracted_data.get("hcp_name", "the HCP")
            text_response = f"I have processed the interaction details for **{hcp}** and auto-populated the form. Feel free to review it and submit!"
        elif action == "edit_interaction":
            field = extracted_data.get("field", "field")
            val = extracted_data.get("new_value", "")
            text_response = f"I've updated the field **{field}** to value **'{val}'** on the form."
        elif action == "summarize_interaction":
            text_response = "Generated a summary for this interaction."
        elif action == "get_follow_up_suggestions":
            text_response = "Here are the suggested follow-up actions based on your interaction."
        elif action == "analyze_hcp_sentiment":
            text_response = "Analyzed HCP sentiment."
            
    return {
        "action": action,
        "extracted_data": extracted_data,
        "text": text_response or "I have processed your request."
    }
