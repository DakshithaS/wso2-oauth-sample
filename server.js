const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = 8080;

// WSO2 APIM Configuration
const WSO2_CONFIG = {
    authorizationURL: 'https://localhost:9443/oauth2/authorize',
    tokenURL: 'https://localhost:9443/oauth2/token',
    userinfoURL: 'https://localhost:9443/oauth2/userinfo',
    apiGatewayURL: 'https://localhost:8243',
    redirectUri: 'http://localhost:8080/callback',
    scope: 'apim:subscribe default openid'
};

// In-memory storage
const authSessions = new Map();

app.use(cors());
app.use(express.json());

// Simple home page
app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>🍕 FoodDelivery Pro - Simple OAuth Test</title>
        <style>
            body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; background: #f5f5f5; }
            .container { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            h1 { color: #333; text-align: center; margin-bottom: 30px; }
            .form-group { margin: 20px 0; }
            label { display: block; font-weight: bold; margin-bottom: 8px; color: #555; }
            input { width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 14px; box-sizing: border-box; }
            button { width: 100%; padding: 15px; background: #28a745; color: white; border: none; border-radius: 6px; font-size: 16px; cursor: pointer; margin-top: 15px; }
            button:hover { background: #218838; }
            .step { background: #f8f9fa; padding: 15px; margin: 15px 0; border-radius: 6px; border-left: 4px solid #007bff; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>🍕 FoodDelivery Pro</h1>
            
            <div class="form-group">
                <label>🔑 Client ID:</label>
                <input type="text" id="clientId" placeholder="Enter your Consumer Key">
            </div>
            
            <div class="form-group">
                <label>🔒 Client Secret:</label>
                <input type="password" id="clientSecret" placeholder="Enter your Consumer Secret">
            </div>
            
            <button onclick="startLogin()">🚀 Start OAuth Login</button>
            
            <div class="step">
                <strong>Steps:</strong><br>
                1. Enter your OAuth credentials above<br>
                2. Click "Start OAuth Login"<br>
                3. Login and authorize<br>
                4. Get access token and test PizzaShack API
            </div>
        </div>
        
        <script>
        function startLogin() {
            const clientId = document.getElementById('clientId').value.trim();
            const clientSecret = document.getElementById('clientSecret').value.trim();
            
            if (!clientId || !clientSecret) {
                alert('Please enter both Client ID and Client Secret!');
                return;
            }
            
            window.location.href = '/login?clientId=' + encodeURIComponent(clientId) + '&clientSecret=' + encodeURIComponent(clientSecret);
        }
        </script>
    </body>
    </html>
    `);
});

// Start OAuth login
app.get('/login', (req, res) => {
    const { clientId, clientSecret } = req.query;
    
    if (!clientId || !clientSecret) {
        return res.send('<h2>❌ Missing credentials</h2><a href="/">Go back</a>');
    }
    
    const state = Math.random().toString(36).substring(7);
    authSessions.set(state, { clientId, clientSecret, timestamp: Date.now() });
    
    const authURL = 
        `${WSO2_CONFIG.authorizationURL}?` +
        `response_type=code&` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(WSO2_CONFIG.redirectUri)}&` +
        `scope=${encodeURIComponent(WSO2_CONFIG.scope)}&` +
        `state=${state}`;
    
    console.log('🔐 Starting OAuth login process');
    res.redirect(authURL);
});

// OAuth callback
app.get('/callback', async (req, res) => {
    const { code, state, error } = req.query;
    
    if (error) {
        return res.send(`<h2>❌ OAuth Error: ${error}</h2><a href="/">Try again</a>`);
    }
    
    if (!code || !authSessions.has(state)) {
        return res.send(`<h2>❌ Invalid request</h2><a href="/">Try again</a>`);
    }
    
    const session = authSessions.get(state);
    console.log('✅ Authorization code received successfully');
    
    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Authorization Code Received</title>
        <style>
            body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; background: #f5f5f5; }
            .container { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            h1 { color: #28a745; text-align: center; }
            .code { background: #f8f9fa; padding: 15px; border-radius: 6px; font-family: monospace; word-break: break-all; margin: 20px 0; }
            button { width: 100%; padding: 15px; background: #007bff; color: white; border: none; border-radius: 6px; font-size: 16px; cursor: pointer; margin: 10px 0; }
            button:hover { opacity: 0.9; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>✅ Authorization Code Received!</h1>
            
            <div class="code">
                <strong>Authorization Code:</strong><br>
                ${code}
            </div>
            
            <button onclick="getToken()">🎫 Get Access Token</button>
            <button onclick="location.href='/'" style="background: #6c757d;">🏠 Start Over</button>
        </div>
        
        <script>
        async function getToken() {
            try {
                const response = await fetch('/token', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        code: '${code}', 
                        state: '${state}' 
                    })
                });
                
                const result = await response.text();
                
                // Replace entire document instead of just body content
                document.open();
                document.write(result);
                document.close();
                
            } catch (error) {
                alert('Error: ' + error.message);
            }
        }
        </script>
    </body>
    </html>
    `);
});

// Get access token
app.post('/token', express.json(), async (req, res) => {
    const { code, state } = req.body;
    
    if (!authSessions.has(state)) {
        return res.status(400).send('<h2>❌ Invalid session</h2>');
    }
    
    const session = authSessions.get(state);
    
    try {
        const tokenResponse = await axios.post(WSO2_CONFIG.tokenURL, 
            new URLSearchParams({
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: WSO2_CONFIG.redirectUri,
                client_id: session.clientId,
                client_secret: session.clientSecret
            }), 
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false })
            }
        );
        
        const tokenData = tokenResponse.data;
        console.log(`✅ Access token obtained successfully!`);
        
        res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Access Token Received</title>
            <style>
                body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; background: #f5f5f5; }
                .container { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                h1 { color: #28a745; text-align: center; }
                .token { background: #f8f9fa; padding: 15px; border-radius: 6px; font-family: monospace; word-break: break-all; margin: 20px 0; font-size: 12px; }
                button { width: 100%; padding: 15px; background: #dc3545; color: white; border: none; border-radius: 6px; font-size: 16px; cursor: pointer; margin: 10px 0; }
                button:hover { opacity: 0.9; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>🎉 Access Token Received!</h1>
                
                <div class="token">
                    <strong>Access Token:</strong><br>
                    ${tokenData.access_token.substring(0, 50)}...<br><br>
                    <strong>Token Type:</strong> ${tokenData.token_type}<br>
                    <strong>Expires In:</strong> ${tokenData.expires_in} seconds<br>
                    <strong>Scope:</strong> ${tokenData.scope || WSO2_CONFIG.scope}
                </div>
                
                <button onclick="testPizzaShack()">🍕 Test PizzaShack API</button>
                <button onclick="location.href='/'" style="background: #6c757d;">🏠 Start Over</button>
            </div>
            
            <script>
            const accessToken = ${JSON.stringify(tokenData.access_token)};
            
            async function testPizzaShack() {
                try {
                    const response = await fetch('/api/pizzashack', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ token: accessToken })
                    });
                    
                    const result = await response.text();
                    document.body.innerHTML = result;
                    
                } catch (error) {
                    alert('Error: ' + error.message);
                }
            }
            </script>
        </body>
        </html>
        `);
        
    } catch (error) {
        console.error('Token exchange failed:', error.message);
        res.status(400).send(`
            <div style="font-family: Arial; max-width: 600px; margin: 50px auto; padding: 20px;">
                <h2>❌ Token Exchange Failed</h2>
                <p>Error: ${error.response?.data?.error || error.message}</p>
                <a href="/">🏠 Try Again</a>
            </div>
        `);
    }
});

// Test PizzaShack API
app.post('/api/pizzashack', express.json(), async (req, res) => {
    const { token } = req.body;
    
    console.log(`🍕 Testing PizzaShack API with token...`);
    
    try {
        // First test UserInfo to verify token
        const userResponse = await axios.get(WSO2_CONFIG.userinfoURL, {
            headers: { 'Authorization': `Bearer ${token}` },
            httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false })
        });
        
        console.log(`✅ UserInfo API works - token is valid`);
        
        // Now test actual PizzaShack API
        let pizzaResponse = null;
        let pizzaError = null;
        
        try {
            console.log(`🍕 Calling PizzaShack API...`);
            pizzaResponse = await axios.get('https://localhost:8243/pizzashack/1.0.0/menu', {
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false }),
                timeout: 5000
            });
            console.log(`✅ PizzaShack API call successful!`);
        } catch (err) {
            console.log(`❌ PizzaShack API failed: ${err.response?.status} - ${err.message}`);
            pizzaError = err;
        }
        
        res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>PizzaShack API Test</title>
            <style>
                body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; background: #f5f5f5; }
                .container { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                h1 { color: #28a745; text-align: center; }
                .result { background: #d4edda; padding: 15px; border-radius: 6px; margin: 20px 0; }
                .error { background: #f8d7da; padding: 15px; border-radius: 6px; margin: 20px 0; }
                .data { background: #f8f9fa; padding: 15px; border-radius: 6px; font-family: monospace; font-size: 12px; white-space: pre-wrap; }
                button { width: 100%; padding: 15px; background: #6c757d; color: white; border: none; border-radius: 6px; font-size: 16px; cursor: pointer; margin: 10px 0; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>🍕 PizzaShack API Test Results</h1>
                
                <div class="result">
                    ✅ <strong>OAuth Token is Valid!</strong><br>
                    📝 UserInfo API responded successfully
                </div>
                
                ${pizzaResponse ? `
                <div class="result">
                    🎉 <strong>PizzaShack API Success!</strong><br>
                    ✅ Real API call to WSO2 APIM Gateway worked!<br>
                    � Endpoint: https://localhost:8243/pizzashack/1.0.0/menu
                </div>
                
                <div class="data">
                    <strong>🍕 Real PizzaShack API Response:</strong>
${JSON.stringify(pizzaResponse.data, null, 2)}
                </div>
                ` : `
                <div class="error">
                    ❌ <strong>PizzaShack API Failed</strong><br>
                    ${pizzaError ? `
                    <strong>Error:</strong> HTTP ${pizzaError.response?.status || 'Network Error'}<br>
                    <strong>Message:</strong> ${pizzaError.message}<br>
                    ${pizzaError.response?.data ? `<strong>Details:</strong> ${JSON.stringify(pizzaError.response.data)}` : ''}
                    ` : 'Unknown error'}
                </div>
                
                <div class="data">
                    <strong>🔍 Endpoint Used:</strong>
• https://localhost:8243/pizzashack/1.0.0/menu

<strong>💡 This means:</strong>
1. OAuth token is VALID (UserInfo API worked)
2. PizzaShack API call failed at the gateway
3. Check if API is properly deployed and accessible
                </div>
                `}
                
                <div class="data">
                    <strong>👤 User Info from OAuth Token:</strong>
${JSON.stringify(userResponse.data, null, 2)}
                </div>
                
                <button onclick="location.href='/'">🏠 Start Over</button>
            </div>
        </body>
        </html>
        `);
        
    } catch (error) {
        console.error('API test failed:', error.message);
        res.status(400).send(`
            <div style="font-family: Arial; max-width: 600px; margin: 50px auto; padding: 20px;">
                <h2>❌ API Test Failed</h2>
                <p><strong>Error:</strong> ${error.response?.data?.error || error.message}</p>
                <p>This indicates the OAuth token is invalid or expired.</p>
                <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0; font-family: monospace; font-size: 12px;">
                    Error Details: ${JSON.stringify(error.response?.data || {message: error.message}, null, 2)}
                </div>
                <a href="/">🏠 Try Again</a>
            </div>
        `);
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Simple FoodDelivery Pro app running on http://localhost:${PORT}`);
    console.log(`🔗 Open: http://localhost:${PORT}`);
    console.log(`🍕 Simple OAuth flow: Login → Get Token → Test PizzaShack API`);
});