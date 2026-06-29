import joblib

try:
    import m2cgen as m2c
    model = joblib.load('../backend/rf_model.pkl')
    code = m2c.export_to_javascript(model)
    with open('../extension/rf_model.js', 'w') as f:
        f.write(code)
    print("Length of JS file:", len(code), "bytes")
except Exception as e:
    print("Error:", e)
