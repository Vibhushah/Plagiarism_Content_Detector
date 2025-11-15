from flask import Flask, request, jsonify
from flask_cors import CORS
from utils import calculate_similarity, calculate_detailed_comparison
import os

app = Flask(__name__)
CORS(app)
MAX_LENGTH = 10000  # 10k characters max per text

@app.route("/compare", methods=["POST"])
def compare():
    data = request.json
    text1 = data.get("text1", "")[:MAX_LENGTH]
    text2 = data.get("text2", "")[:MAX_LENGTH]
    
    if not text1 or not text2:
        return jsonify({"error": "Both texts must be non-empty"}), 400
        
    try:
        # Basic similarity score
        similarity = calculate_similarity(text1, text2)
        
        # Detailed comparison with matches
        detailed = calculate_detailed_comparison(text1, text2)
        
        return jsonify({
            "similarity": round(similarity, 2),
            "matches": detailed["matches"],
            "text1": text1,
            "text2": text2
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)