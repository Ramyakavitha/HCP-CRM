import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# SQLite DB file
DATABASE_URL = "sqlite:///./hcp_crm.db"

engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    from models import HCP
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if HCPs already exist, if not seed them
        if db.query(HCP).count() == 0:
            sample_hcps = [
                HCP(
                    name="Dr. Jane Smith",
                    specialty="Cardiology",
                    institution="Metro General Hospital",
                    email="jane.smith@metro.org",
                    territory="Northeast"
                ),
                HCP(
                    name="Dr. John Doe",
                    specialty="Oncology",
                    institution="Cancer Care Institute",
                    email="john.doe@cancercare.org",
                    territory="Southeast"
                ),
                HCP(
                    name="Dr. Alice Johnson",
                    specialty="Pediatrics",
                    institution="Children's Clinic",
                    email="alice.j@childrens.org",
                    territory="Midwest"
                ),
                HCP(
                    name="Dr. Bob Williams",
                    specialty="Neurology",
                    institution="Brain Health Center",
                    email="bob.w@brainhealth.org",
                    territory="West"
                ),
                HCP(
                    name="Dr. Clara Davis",
                    specialty="Endocrinology",
                    institution="Diabetes & Endocrine Center",
                    email="clara.d@diabetescenter.org",
                    territory="Southwest"
                )
            ]
            db.add_all(sample_hcps)
            db.commit()
            print("Database successfully seeded with 5 HCPs.")
    except Exception as e:
        print(f"Error during database initialization/seeding: {e}")
        db.rollback()
    finally:
        db.close()
