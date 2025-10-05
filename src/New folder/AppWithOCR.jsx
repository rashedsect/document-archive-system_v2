import React, { useState, useRef } from 'react';
import { Camera, Upload, FolderOpen, Settings, Plus, Save, Cloud, Search, FileText, CheckCircle, X } from 'lucide-react';
import Tesseract from 'tesseract.js';

// [Copy the entire App code from artifact but replace the extractNameFromImage function with this:]

const extractNameFromImage = async (file) => {
  setIsProcessing(true);
  try {
    const result = await Tesseract.recognize(
      file,
      'eng+ara', // English + Arabic support
      {
        logger: m => console.log(m)
      }
    );
    
    const text = result.data.text;
    
    // Extract name patterns (customize based on your needs)
    const lines = text.split('\n').filter(line => line.trim().length > 3);
    const possibleName = lines[0] || 'Unknown Customer';
    
    setIsProcessing(false);
    return possibleName.trim();
  } catch (error) {
    console.error('OCR Error:', error);
    setIsProcessing(false);
    return 'Unknown Customer';
  }
};