# PDF Genie

This is a web application built with Next.js that allows users to upload a PDF document and have an interactive conversation about its content. The app leverages the Google Gemini API to understand the document's context and answer questions in a conversational manner.

---

## Features ✨

* **Drag & Drop PDF Upload:** Easily upload PDF files through a modern, user-friendly interface.
* **Interactive Chat:** Ask questions about the uploaded PDF in a natural, conversational way.
* **Context-Aware Responses:** The application maintains the context of the conversation, allowing for follow-up questions.
* **Secure & Private:** The PDF is processed entirely in the user's browser, and its content is only sent to the API during the active conversation.

---

## The Importance of Context Caching in Conversational AI

Imagine trying to have a conversation with someone who has no short-term memory. You tell them a story, and then you ask, "What was the most interesting part?" They would have no idea what you're talking about because they've already forgotten the story.

This is the challenge with many AI models. By default, they are **stateless**, meaning each API request is independent and has no memory of previous interactions. To have a meaningful, back-and-forth conversation, the AI needs to be reminded of the context—the story, the document, and the previous questions and answers.

**Context caching** is the strategy of providing this memory to the AI. It ensures that the model has all the necessary information to understand the flow of the conversation and provide relevant, intelligent responses.

---

## How We Implemented Context Caching

In this project, we've implemented a **client-side context caching** strategy. Instead of relying on a server to remember the conversation, we build the entire context with every single API call.

Here’s how it works inside the `handleAskQuestion` function:

1.  **Priming the Context:** When a question is asked, we create a `promptHistory` array. The very first two items in this array are always:
    * The **entire text content of the uploaded PDF**.
    * A simple acknowledgment from the "model" to confirm it has the context.

2.  **Appending the Conversation:** We then loop through the entire chat history (all previous user questions and model answers) and append each one to the `promptHistory` array.

3.  **Sending the Full Package:** This complete array—containing the original PDF text and the full conversation history—is then sent to the Gemini API.

This method ensures that for every query, the Gemini model has the complete picture. It knows the source document you're talking about and remembers everything that has been said, allowing it to function like a true conversational partner.

---

## Getting Started 🚀

To run this project on your local machine, follow these steps:

**1. Clone the repository:**

```bash
git clone [https://github.com/YOUR_USERNAME/YOUR_REPOSITORY_NAME.git](https://github.com/YOUR_USERNAME/YOUR_REPOSITORY_NAME.git)
cd YOUR_REPOSITORY_NAME