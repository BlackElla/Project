from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import os
from train import extract_features

app = Flask(__name__)
# Enable CORS for all domains, specifically allows extension content scripts
CORS(app)

model_path = os.path.join(os.path.dirname(__file__), 'rf_model.pkl')
model = None

@app.before_request
def load_model():
    global model
    if model is None:
        if os.path.exists(model_path):
            model = joblib.load(model_path)
            print("Model loaded successfully.")
        else:
            print("Warning: Model file not found. Run train.py first.")

@app.route('/predict', methods=['POST'])
def predict():
    if model is None:
        return jsonify({"error": "Model not trained yet."}), 500

    data = request.json
    url = data.get('url')
    
    if not url:
        return jsonify({"error": "URL not provided"}), 400

    # Extract features for the provided URL
    features = extract_features(url)
    
    # Model expects a 2D array
    prediction = model.predict([features])[0]
    
    # 0 = phishing, 1 = legitimate
    result = "legitimate" if prediction == 1 else "phishing"
    
    return jsonify({
        "url": url,
        "prediction": result,
        "features": {
            "hostname_length": features[0],
            "path_length": features[1],
            "num_dots": features[2],
            "num_hyphens": features[3],
            "has_at": features[4],
            "has_double_slash": features[5],
            "num_digits": features[6],
            "has_ip": features[7],
            "has_sensitive": features[8],
            "has_shortener": features[9],
            "is_https": features[10],
            "num_special_chars": features[11],
            "num_subdomains": features[12]
        }
    })

if __name__ == '__main__':
    # Run the server on port 5000
    app.run(debug=True, port=5000)
