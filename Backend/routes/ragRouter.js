
const express = require('express');
const multer = require('multer');

const Document = require('../models/Document');
const {
    generateEmbedding,
    generateAnswer
} = require('../services/gemini');

const chunkText = require('../utils/chunkText');

const router = express.Router();

// PDF upload configuration
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype !== 'application/pdf') {
            return cb(new Error('Only PDF files are allowed'));
        }

        cb(null, true);
    }
});

// Extract text from PDF
const extractPDFText = async (buffer) => {
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');

    const pdfData = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
    }).promise;

    let fullText = '';

    for (let pageNumber = 1; pageNumber <= pdfData.numPages; pageNumber++) {
        const page = await pdfData.getPage(pageNumber);
        const content = await page.getTextContent();

        const pageText = content.items
            .map(item => item.str || '')
            .join(' ');

        fullText += pageText + '\n';
    }

    return fullText.trim();
};

// =================================
// 1. PDF UPLOAD API
// =================================

router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a PDF file'
            });
        }

        console.log('PDF Upload:', req.file.originalname);

        const text = await extractPDFText(req.file.buffer);

        if (!text) {
            return res.status(400).json({
                success: false,
                message: 'No readable text found in PDF'
            });
        }

        const chunks = chunkText(text);

        if (chunks.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No text chunks generated'
            });
        }

        const documents = [];

        for (const chunk of chunks) {
            const embedding = await generateEmbedding(
                chunk,
                'RETRIEVAL_DOCUMENT'
            );

            documents.push({
                filename: req.file.originalname,
                text: chunk,
                embedding
            });
        }

        await Document.insertMany(documents);

        return res.status(201).json({
            success: true,
            message: 'PDF uploaded successfully',
            filename: req.file.originalname,
            totalChunks: documents.length
        });

    } catch (error) {
        console.error('PDF Upload Error:', error);

        return res.status(500).json({
            success: false,
            message: 'PDF upload failed',
            error: error.message
        });
    }
});

// =================================
// 2. CHAT WITH PDF API
// =================================

router.post('/chat', async (req, res) => {
    try {
        const { question } = req.body;

        if (
            !question ||
            typeof question !== 'string' ||
            !question.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid question'
            });
        }

        const queryEmbedding = await generateEmbedding(
            question.trim(),
            'RETRIEVAL_QUERY'
        );

        const results = await Document.aggregate([
            {
                $vectorSearch: {
                    index: 'vector_index',
                    path: 'embedding',
                    queryVector: queryEmbedding,
                    numCandidates: 50,
                    limit: 4
                }
            },
            {
                $project: {
                    _id: 0,
                    filename: 1,
                    text: 1,
                    score: {
                        $meta: 'vectorSearchScore'
                    }
                }
            }
        ]);

        const context = results
            .map((item, index) => `
                Source ${index + 1}
                Filename: ${item.filename}
                Content: ${item.text}
            `)
            .join('\n\n');

        const answer = await generateAnswer(
            question.trim(),
            context
        );

        return res.status(200).json({
            success: true,
            question: question,
            answer,
            sources: results.map(item => ({
                filename: item.filename,
                score: item.score
            }))
        });

    } catch (error) {
        console.error('RAG Chat Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Chat failed',
            error: error.message
        });
    }
});

module.exports = router;
