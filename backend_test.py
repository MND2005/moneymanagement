import requests
import sys
import json
from datetime import datetime, timezone

class SocietyFinanceAPITester:
    def __init__(self, base_url="https://society-finance-5.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.user_token = None
        self.admin_user = None
        self.regular_user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.collection_id = None
        self.expense_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, description=""):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        if description:
            print(f"   Description: {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_signup(self):
        """Test admin user signup"""
        admin_data = {
            "email": f"admin_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "AdminPass123!",
            "full_name": "Test Admin User",
            "is_admin": True
        }
        
        success, response = self.run_test(
            "Admin Signup",
            "POST",
            "auth/signup",
            200,
            data=admin_data,
            description="Create admin user account"
        )
        
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            self.admin_user = response['user']
            print(f"   Admin user created: {self.admin_user['email']}")
            return True
        return False

    def test_regular_user_signup(self):
        """Test regular user signup"""
        user_data = {
            "email": f"user_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "UserPass123!",
            "full_name": "Test Regular User",
            "is_admin": False
        }
        
        success, response = self.run_test(
            "Regular User Signup",
            "POST",
            "auth/signup",
            200,
            data=user_data,
            description="Create regular user account"
        )
        
        if success and 'access_token' in response:
            self.user_token = response['access_token']
            self.regular_user = response['user']
            print(f"   Regular user created: {self.regular_user['email']}")
            return True
        return False

    def test_login(self):
        """Test login functionality"""
        if not self.admin_user:
            return False
            
        login_data = {
            "email": self.admin_user['email'],
            "password": "AdminPass123!"
        }
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=login_data,
            description="Login with admin credentials"
        )
        
        return success and 'access_token' in response

    def test_get_me(self):
        """Test get current user endpoint"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            token=self.admin_token,
            description="Get current user profile"
        )
        
        return success and response.get('email') == self.admin_user['email']

    def test_add_collection_admin(self):
        """Test adding collection as admin"""
        collection_data = {
            "member_name": "John Doe",
            "amount": 5000.0,
            "date": datetime.now(timezone.utc).isoformat(),
            "payment_method": "UPI",
            "purpose": "Monthly Maintenance",
            "category": "Maintenance",
            "notes": "Test collection entry"
        }
        
        success, response = self.run_test(
            "Add Collection (Admin)",
            "POST",
            "collections",
            200,
            data=collection_data,
            token=self.admin_token,
            description="Admin adds new collection"
        )
        
        if success and 'id' in response:
            self.collection_id = response['id']
            print(f"   Collection created with ID: {self.collection_id}")
            return True
        return False

    def test_add_collection_user(self):
        """Test adding collection as regular user (should fail)"""
        collection_data = {
            "member_name": "Jane Doe",
            "amount": 3000.0,
            "date": datetime.now(timezone.utc).isoformat(),
            "payment_method": "Cash",
            "purpose": "Security Fee",
            "category": "Security"
        }
        
        success, response = self.run_test(
            "Add Collection (User - Should Fail)",
            "POST",
            "collections",
            403,
            data=collection_data,
            token=self.user_token,
            description="Regular user tries to add collection (should be forbidden)"
        )
        
        return success  # Success means we got the expected 403 status

    def test_get_collections(self):
        """Test getting collections list"""
        success, response = self.run_test(
            "Get Collections",
            "GET",
            "collections",
            200,
            token=self.admin_token,
            description="Get all collections"
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} collections")
            return True
        return False

    def test_add_expense_admin(self):
        """Test adding expense as admin"""
        expense_data = {
            "category": "Utilities",
            "amount": 2500.0,
            "date": datetime.now(timezone.utc).isoformat(),
            "description": "Electricity bill for common areas"
        }
        
        success, response = self.run_test(
            "Add Expense (Admin)",
            "POST",
            "expenses",
            200,
            data=expense_data,
            token=self.admin_token,
            description="Admin adds new expense"
        )
        
        if success and 'id' in response:
            self.expense_id = response['id']
            print(f"   Expense created with ID: {self.expense_id}")
            return True
        return False

    def test_add_expense_user(self):
        """Test adding expense as regular user (should fail)"""
        expense_data = {
            "category": "Maintenance",
            "amount": 1500.0,
            "date": datetime.now(timezone.utc).isoformat(),
            "description": "Garden maintenance"
        }
        
        success, response = self.run_test(
            "Add Expense (User - Should Fail)",
            "POST",
            "expenses",
            403,
            data=expense_data,
            token=self.user_token,
            description="Regular user tries to add expense (should be forbidden)"
        )
        
        return success  # Success means we got the expected 403 status

    def test_get_expenses(self):
        """Test getting expenses list"""
        success, response = self.run_test(
            "Get Expenses",
            "GET",
            "expenses",
            200,
            token=self.admin_token,
            description="Get all expenses"
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} expenses")
            return True
        return False

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, response = self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.admin_token,
            description="Get dashboard statistics"
        )
        
        if success:
            required_fields = ['total_collection', 'total_expenses', 'available_balance', 'total_members']
            has_all_fields = all(field in response for field in required_fields)
            if has_all_fields:
                print(f"   Stats: Collection={response['total_collection']}, Expenses={response['total_expenses']}, Balance={response['available_balance']}, Members={response['total_members']}")
                return True
        return False

    def test_delete_collection_admin(self):
        """Test deleting collection as admin"""
        if not self.collection_id:
            print("   Skipping - No collection ID available")
            return True
            
        success, response = self.run_test(
            "Delete Collection (Admin)",
            "DELETE",
            f"collections/{self.collection_id}",
            200,
            token=self.admin_token,
            description="Admin deletes collection"
        )
        
        return success

    def test_delete_expense_admin(self):
        """Test deleting expense as admin"""
        if not self.expense_id:
            print("   Skipping - No expense ID available")
            return True
            
        success, response = self.run_test(
            "Delete Expense (Admin)",
            "DELETE",
            f"expenses/{self.expense_id}",
            200,
            token=self.admin_token,
            description="Admin deletes expense"
        )
        
        return success

    def test_unauthorized_access(self):
        """Test accessing protected endpoints without token"""
        success, response = self.run_test(
            "Unauthorized Access",
            "GET",
            "collections",
            401,
            description="Access collections without token (should fail)"
        )
        
        return success  # Success means we got the expected 401 status

def main():
    print("🚀 Starting Society Finance API Testing...")
    print("=" * 60)
    
    tester = SocietyFinanceAPITester()
    
    # Test sequence
    test_results = []
    
    # Authentication Tests
    print("\n📋 AUTHENTICATION TESTS")
    print("-" * 30)
    test_results.append(("Admin Signup", tester.test_admin_signup()))
    test_results.append(("Regular User Signup", tester.test_regular_user_signup()))
    test_results.append(("Login", tester.test_login()))
    test_results.append(("Get Current User", tester.test_get_me()))
    test_results.append(("Unauthorized Access", tester.test_unauthorized_access()))
    
    # Collections Tests
    print("\n💰 COLLECTIONS TESTS")
    print("-" * 30)
    test_results.append(("Add Collection (Admin)", tester.test_add_collection_admin()))
    test_results.append(("Add Collection (User - Should Fail)", tester.test_add_collection_user()))
    test_results.append(("Get Collections", tester.test_get_collections()))
    
    # Expenses Tests
    print("\n💸 EXPENSES TESTS")
    print("-" * 30)
    test_results.append(("Add Expense (Admin)", tester.test_add_expense_admin()))
    test_results.append(("Add Expense (User - Should Fail)", tester.test_add_expense_user()))
    test_results.append(("Get Expenses", tester.test_get_expenses()))
    
    # Dashboard Tests
    print("\n📊 DASHBOARD TESTS")
    print("-" * 30)
    test_results.append(("Dashboard Stats", tester.test_dashboard_stats()))
    
    # Cleanup Tests
    print("\n🗑️ CLEANUP TESTS")
    print("-" * 30)
    test_results.append(("Delete Collection (Admin)", tester.test_delete_collection_admin()))
    test_results.append(("Delete Expense (Admin)", tester.test_delete_expense_admin()))
    
    # Print Results
    print("\n" + "=" * 60)
    print("📊 TEST RESULTS SUMMARY")
    print("=" * 60)
    
    passed_tests = []
    failed_tests = []
    
    for test_name, result in test_results:
        if result:
            passed_tests.append(test_name)
            print(f"✅ {test_name}")
        else:
            failed_tests.append(test_name)
            print(f"❌ {test_name}")
    
    print(f"\n📈 Overall Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    print(f"✅ Passed: {len(passed_tests)}")
    print(f"❌ Failed: {len(failed_tests)}")
    
    if failed_tests:
        print(f"\n🔍 Failed Tests:")
        for test in failed_tests:
            print(f"   - {test}")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())