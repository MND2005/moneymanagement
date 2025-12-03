from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production-12345678')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    is_admin: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    is_admin: bool = False

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class MoneyCollection(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    member_name: str
    amount: float
    date: datetime
    payment_method: str
    purpose: str
    category: str
    notes: Optional[str] = None
    added_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MoneyCollectionCreate(BaseModel):
    member_name: str
    amount: float
    date: datetime
    payment_method: str
    purpose: str
    category: str
    notes: Optional[str] = None

class Expense(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category: str
    amount: float
    date: datetime
    description: str
    added_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ExpenseCreate(BaseModel):
    category: str
    amount: float
    date: datetime
    description: str

class DashboardStats(BaseModel):
    total_collection: float
    total_expenses: float
    available_balance: float
    total_members: int
    recent_collections: List[MoneyCollection]
    recent_expenses: List[Expense]
    monthly_trend: dict
    category_breakdown: dict

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user)

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not authorized. Admin access required.")
    return current_user

# Auth Routes
@api_router.post("/auth/signup", response_model=Token)
async def signup(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        is_admin=user_data.is_admin
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    user_dict['password'] = get_password_hash(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    # Create token
    access_token = create_access_token(data={"sub": user.id, "email": user.email})
    
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Convert datetime
    if isinstance(user_doc['created_at'], str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**{k: v for k, v in user_doc.items() if k != 'password'})
    access_token = create_access_token(data={"sub": user.id, "email": user.email})
    
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Money Collection Routes
@api_router.post("/collections", response_model=MoneyCollection)
async def add_collection(collection_data: MoneyCollectionCreate, admin_user: User = Depends(get_admin_user)):
    collection = MoneyCollection(**collection_data.model_dump(), added_by=admin_user.email)
    doc = collection.model_dump()
    doc['date'] = doc['date'].isoformat()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.collections.insert_one(doc)
    return collection

@api_router.get("/collections", response_model=List[MoneyCollection])
async def get_collections(current_user: User = Depends(get_current_user)):
    collections = await db.collections.find({}, {"_id": 0}).sort("date", -1).to_list(1000)
    for c in collections:
        if isinstance(c['date'], str):
            c['date'] = datetime.fromisoformat(c['date'])
        if isinstance(c['created_at'], str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
    return collections

@api_router.delete("/collections/{collection_id}")
async def delete_collection(collection_id: str, admin_user: User = Depends(get_admin_user)):
    result = await db.collections.delete_one({"id": collection_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Collection not found")
    return {"message": "Collection deleted successfully"}

# Expense Routes
@api_router.post("/expenses", response_model=Expense)
async def add_expense(expense_data: ExpenseCreate, admin_user: User = Depends(get_admin_user)):
    expense = Expense(**expense_data.model_dump(), added_by=admin_user.email)
    doc = expense.model_dump()
    doc['date'] = doc['date'].isoformat()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.expenses.insert_one(doc)
    return expense

@api_router.get("/expenses", response_model=List[Expense])
async def get_expenses(current_user: User = Depends(get_current_user)):
    expenses = await db.expenses.find({}, {"_id": 0}).sort("date", -1).to_list(1000)
    for e in expenses:
        if isinstance(e['date'], str):
            e['date'] = datetime.fromisoformat(e['date'])
        if isinstance(e['created_at'], str):
            e['created_at'] = datetime.fromisoformat(e['created_at'])
    return expenses

@api_router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str, admin_user: User = Depends(get_admin_user)):
    result = await db.expenses.delete_one({"id": expense_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {"message": "Expense deleted successfully"}

# Dashboard Stats
@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    # Get all collections and expenses
    collections = await db.collections.find({}, {"_id": 0}).to_list(10000)
    expenses = await db.expenses.find({}, {"_id": 0}).to_list(10000)
    
    # Convert datetime strings
    for c in collections:
        if isinstance(c['date'], str):
            c['date'] = datetime.fromisoformat(c['date'])
        if isinstance(c['created_at'], str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
    
    for e in expenses:
        if isinstance(e['date'], str):
            e['date'] = datetime.fromisoformat(e['date'])
        if isinstance(e['created_at'], str):
            e['created_at'] = datetime.fromisoformat(e['created_at'])
    
    # Calculate totals
    total_collection = sum(c['amount'] for c in collections)
    total_expenses = sum(e['amount'] for e in expenses)
    available_balance = total_collection - total_expenses
    
    # Get unique members
    unique_members = set(c['member_name'] for c in collections)
    total_members = len(unique_members)
    
    # Recent transactions
    recent_collections = sorted(collections, key=lambda x: x['date'], reverse=True)[:5]
    recent_expenses = sorted(expenses, key=lambda x: x['date'], reverse=True)[:5]
    
    # Monthly trend
    monthly_trend = {}
    for c in collections:
        month_key = c['date'].strftime("%Y-%m")
        if month_key not in monthly_trend:
            monthly_trend[month_key] = {"collections": 0, "expenses": 0}
        monthly_trend[month_key]["collections"] += c['amount']
    
    for e in expenses:
        month_key = e['date'].strftime("%Y-%m")
        if month_key not in monthly_trend:
            monthly_trend[month_key] = {"collections": 0, "expenses": 0}
        monthly_trend[month_key]["expenses"] += e['amount']
    
    # Category breakdown
    collection_categories = {}
    for c in collections:
        cat = c.get('category', 'Other')
        collection_categories[cat] = collection_categories.get(cat, 0) + c['amount']
    
    expense_categories = {}
    for e in expenses:
        cat = e.get('category', 'Other')
        expense_categories[cat] = expense_categories.get(cat, 0) + e['amount']
    
    category_breakdown = {
        "collections": collection_categories,
        "expenses": expense_categories
    }
    
    return DashboardStats(
        total_collection=total_collection,
        total_expenses=total_expenses,
        available_balance=available_balance,
        total_members=total_members,
        recent_collections=[MoneyCollection(**c) for c in recent_collections],
        recent_expenses=[Expense(**e) for e in recent_expenses],
        monthly_trend=monthly_trend,
        category_breakdown=category_breakdown
    )

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
