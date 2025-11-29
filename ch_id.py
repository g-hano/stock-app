import requests

# Replace with your bot token
BOT_TOKEN = "8347088317:AAFiRSNss_BBoW7aIQjUKwqxCl10nI16uMo"

def get_chat_id():
    url = f"https://api.telegram.org/bot{BOT_TOKEN}/getUpdates"
    
    try:
        response = requests.get(url)
        data = response.json()
        
        if data.get('ok'):
            updates = data.get('result', [])
            if updates:
                chat_id = updates[0]['message']['chat']['id']
                print(f"Your Chat ID is: {chat_id}")
                print(f"Your username is: {updates[0]['message']['chat'].get('username', 'N/A')}")
                print(f"Your first name is: {updates[0]['message']['chat'].get('first_name', 'N/A')}")
            else:
                print("No updates found. Send a message to your bot first!")
        else:
            print(f"Error: {data.get('description')}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    get_chat_id()