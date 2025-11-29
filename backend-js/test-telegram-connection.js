/**
 * Quick Telegram API Connection Test
 * Run this to diagnose Telegram bot connection issues
 * 
 * Usage: node test-telegram-connection.js
 */

const https = require('https');

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "8347088317:AAFiRSNss_BBoW7aIQjUKwqxCl10nI16uMo";
const API_URL = `https://api.telegram.org/bot${BOT_TOKEN}/getMe`;

console.log('🔍 Testing Telegram Bot Connection...\n');
console.log('📡 Connecting to:', API_URL.replace(BOT_TOKEN, BOT_TOKEN.substring(0, 10) + '...[REDACTED]'));
console.log('⏳ Please wait...\n');

// Test 1: Basic HTTPS request to Telegram API
https.get(API_URL, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const response = JSON.parse(data);
      
      if (response.ok) {
        console.log('✅ SUCCESS! Telegram bot connection works!\n');
        console.log('📱 Bot Information:');
        console.log('   Username:', '@' + response.result.username);
        console.log('   First Name:', response.result.first_name);
        console.log('   ID:', response.result.id);
        console.log('   Can Join Groups:', response.result.can_join_groups);
        console.log('   Can Read Messages:', response.result.can_read_all_group_messages);
        console.log('\n🎉 Your bot is ready to use!');
        console.log('\n💡 You can now start your backend server with: npm run dev');
      } else {
        console.error('❌ FAILED! Bot token might be invalid\n');
        console.error('Response:', response);
        console.log('\n💡 Solutions:');
        console.log('   1. Check your bot token with @BotFather on Telegram');
        console.log('   2. Create a new bot if needed');
      }
    } catch (err) {
      console.error('❌ FAILED! Invalid response from Telegram API\n');
      console.error('Error:', err.message);
      console.error('Response:', data);
    }
  });
  
}).on('error', (err) => {
  console.error('❌ CONNECTION FAILED!\n');
  console.error('Error:', err.message);
  console.error('Error Code:', err.code);
  
  console.log('\n📋 Diagnosis:');
  
  if (err.code === 'ECONNRESET') {
    console.log('   ⚠️  Connection was reset by the remote server');
    console.log('   🔍 This usually means:');
    console.log('      - Firewall is blocking the connection');
    console.log('      - Antivirus is interfering');
    console.log('      - Network/ISP is blocking Telegram API');
    console.log('      - You might be in a country that blocks Telegram');
  } else if (err.code === 'ECONNREFUSED') {
    console.log('   ⚠️  Connection was refused');
    console.log('   🔍 The Telegram API server refused the connection');
  } else if (err.code === 'ETIMEDOUT') {
    console.log('   ⚠️  Connection timed out');
    console.log('   🔍 Network is too slow or blocking the request');
  } else if (err.code === 'ENOTFOUND') {
    console.log('   ⚠️  Cannot resolve api.telegram.org');
    console.log('   🔍 DNS issue or no internet connection');
  }
  
  console.log('\n💡 Solutions:');
  console.log('   1. Check your internet connection');
  console.log('   2. Disable firewall/antivirus temporarily to test');
  console.log('   3. If Telegram is blocked in your region:');
  console.log('      - Use a VPN');
  console.log('      - Configure a proxy');
  console.log('      - Or disable the Telegram bot feature');
  console.log('   4. Check Windows Firewall:');
  console.log('      - Allow Node.js through firewall');
  console.log('      - Settings > Update & Security > Windows Security > Firewall');
  
  console.log('\n📖 More help: See backend-js/TEST_TELEGRAM_CONNECTION.md');
  
  process.exit(1);
});

// Timeout after 10 seconds
setTimeout(() => {
  console.error('\n❌ CONNECTION TIMEOUT!\n');
  console.error('The request took too long to respond.\n');
  console.log('💡 This might indicate:');
  console.log('   - Very slow internet connection');
  console.log('   - Network is blocking Telegram');
  console.log('   - Firewall is interfering\n');
  console.log('📖 See backend-js/TEST_TELEGRAM_CONNECTION.md for solutions');
  process.exit(1);
}, 10000);


