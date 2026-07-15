
from sqlalchemy import Column, Integer, String, Text, JSON
from database import Base

class HCPInteraction(Base):
    __tablename__ = "hcp_interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_name = Column(String(255), nullable=True)
    interaction_type = Column(String(50), nullable=True)
    date = Column(String(50), nullable=True)
    time = Column(String(50), nullable=True)
    attendees = Column(JSON, nullable=True)
    topics_discussed = Column(JSON, nullable=True)
    materials_provided = Column(JSON, nullable=True)
    sentiment = Column(String(50), nullable=True)
    outcomes = Column(Text, nullable=True)
    follow_up_action = Column(Text, nullable=True)
    ai_suggestions = Column(JSON, nullable=True)
