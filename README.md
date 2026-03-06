# 🍕 Simple OAuth Test App

Simple app to test WSO2 APIM OAuth flow.

## � WSO2 Setup (First Time Only)

### 1. Create Test User
- Open: https://localhost:9443/carbon/user/user-mgt.jsp  
- Login with admin credentials
- Add User: `testuser` / `Test@123`

### 2. Publish PizzaShack API
- Open: https://localhost:9443/publisher
- Login with admin credentials
- Deploy Sample API → PizzaShack
- Publish it

### 3. Create Application  
- Open: https://localhost:9443/devportal
- Login: testuser/Test@123
- Applications → Add Application → "TestApp"
- Production Keys → Generate Keys
- Copy Client ID & Client Secret

### 4. Subscribe to API
- APIs → PizzaShack → Subscribe
- Select "TestApp"

## 🚀 Quick Start

1. **Start the app:**
   ```bash
   node server.js
   ```

2. **Open browser:**
   ```
   http://localhost:8080
   ```

3. **Enter credentials:**
   - Client ID (from step 3 above)
   - Client Secret (from step 3 above)

4. **Test the flow:**
   - Login → Get Token → Test PizzaShack API

## 📝 What it does:

- Simple OAuth 2.0 authorization code flow
- Gets access token from WSO2 APIM
- Calls PizzaShack API at WSO2 Gateway
- Shows results

That's it! 🎉
