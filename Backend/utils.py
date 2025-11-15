import ctypes
import json

# Load the compiled C library
try:
    lib = ctypes.CDLL('./detector.dll')
except:
    raise RuntimeError("Failed to load detector library. Please compile detector.c first")

# Configure function signatures
lib.compare.restype = ctypes.c_float
lib.compare.argtypes = [ctypes.c_char_p, ctypes.c_char_p]

lib.compare_detailed.restype = ctypes.c_char_p
lib.compare_detailed.argtypes = [ctypes.c_char_p, ctypes.c_char_p]

def calculate_similarity(text1, text2):
    """Calculate basic similarity percentage"""
    return lib.compare(text1.encode('utf-8'), text2.encode('utf-8'))

def calculate_detailed_comparison(text1, text2):
    """Get detailed comparison with matched phrases"""
    result = lib.compare_detailed(text1.encode('utf-8'), text2.encode('utf-8'))
    return json.loads(result.decode('utf-8'))