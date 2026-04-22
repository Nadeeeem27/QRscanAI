import requests

BASE_URL = "http://localhost:8001/api/chat/"

def test_chat(language):
    print(f"Testing chat in {language}...")
    data = {
        "product_id": 1, 
        "question": "What is this product?",
        "language": language
    }
    try:
        response = requests.post(BASE_URL, json=data)
        if response.status_code == 200:
            answer = response.json()['answer']
            if language == 'en':
                print(f"Response ({language}): {answer}")
            else:
                print(f"Response ({language}): [Received response with length {len(answer)}]")
        else:
            print(f"Error ({language}): {response.status_code} - {response.text}")
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == "__main__":
    # Test English
    test_chat('en')
    # Test Malayalam
    test_chat('ml')
