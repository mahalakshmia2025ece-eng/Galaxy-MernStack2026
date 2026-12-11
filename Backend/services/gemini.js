
const getAI = async () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing!");
    }

    const { GoogleGenAI } = await import("@google/genai");

    return new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
    });
};

// Generate embeddings
const generateEmbedding = async (
    text,
    taskType = "RETRIEVAL_DOCUMENT"
) => {
    const ai = await getAI();

    const response = await ai.models.embedContent({
        model: "gemini-embedding-001",
        contents: text,
        config: {
            taskType,
            outputDimensionality: 768
        }
    });

    return response.embeddings[0].values;
};

// Generate answers
const generateAnswer = async (question, context) => {
    const ai = await getAI();

    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `
            You are a helpful AI document assistant.

            If document context is provided, use it to answer
            the user's question accurately.

            If the answer is not available in the document,
            clearly mention that and do not invent information.

            If no document context is available, answer using
            your general knowledge.

            Document Context:
            ${context || "No document context available."}

            User Question:
            ${question}
        `
    });

    return response.text;
};

module.exports = {
    generateEmbedding,
    generateAnswer
};
