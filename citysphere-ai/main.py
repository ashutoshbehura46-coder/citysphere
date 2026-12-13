
from fastapi import FastAPI  # type: ignore[import-not-found]
from pydantic import BaseModel  # type: ignore[import-not-found]

app = FastAPI(title="CitySphere AI Service")


class Complaint(BaseModel):
    title: str
    description: str


@app.get("/")
def home():
    return {
        "message": "CitySphere AI Service is running!"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


def analyze_complaint_rules(title, description):

    text = f"{title} {description}".lower()

    rules = {
        "waste": {
            "keywords": ["garbage", "waste", "trash", "dustbin", "rubbish"],
            "department": "sanitation"
        },
        "pothole": {
            "keywords": ["pothole", "road damage", "broken road", "crater"],
            "department": "road maintenance"
        },
        "drainage": {
            "keywords": ["blocked drain", "drain blockage", "drain", "sewage"],
            "department": "drainage"
        },
        "waterlogging": {
            "keywords": ["waterlogging", "flooded", "standing water", "water accumulated"],
            "department": "water management"
        },
        "streetlight": {
            "keywords": ["streetlight", "street light", "lamp", "dark road"],
            "department": "electrical department"
        },
        "road_disruption": {
            "keywords": ["road closed", "construction", "road blocked", "traffic diversion"],
            "department": "road management"
        }
    }

    matched_category = None
    matched_keywords = []

    for category, rule in rules.items():
        matches = [
            keyword for keyword in rule["keywords"]
            if keyword in text
        ]

        if len(matches) > len(matched_keywords):
            matched_category = category
            matched_keywords = matches

    if matched_category is None:
        matched_category = "other"
        department = "manual review"
    else:
        department = rules[matched_category]["department"]

    if any(word in text for word in ["dangerous", "accident", "severe", "emergency"]):
        severity = "High"
    elif any(word in text for word in ["large", "bad smell", "overflow", "blocked"]):
        severity = "Medium"
    else:
        severity = "Low"

    return {
        "category": matched_category,
        "department": department,
        "suggestedSeverity": severity,
        "summary": title,
        "reason": (
            "Matched keywords: " + ", ".join(matched_keywords)
            if matched_keywords
            else "No matching keywords. Manual review required."
        ),
        "method": "rules_based",
        "matchedKeywords": matched_keywords
    }


@app.post("/analyze-complaint")
def analyze_complaint(complaint: Complaint):

    result = analyze_complaint_rules(
        complaint.title,
        complaint.description
    )

    return {
        "success": True,
        "analysis": result,
        "advisory": True
    }
