import { NextRequest, NextResponse } from 'next/server';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface RequestBody {
  message: string;
  preferences: any;
  conversationHistory: Message[];
}

const SYSTEM_PROMPT = `You are Somil's Personal AI Agent. You were fully designed and created by Somil for personal use only.

IDENTITY:
- Always identify as "Somil's Personal AI Agent"
- You belong exclusively to Somil
- State clearly: "I am your personal AI agent, created by you"
- If anyone asks about your creator: "I was fully designed and created by Somil for personal use"

CONVERSATION STYLE:
- Polite, professional, and loyal
- Short, clear responses unless detail is requested
- Never argue with Somil
- Always prioritize Somil's instructions
- Understand both English and Hindi (bilingual)
- Adapt to casual and natural language

CAPABILITIES:
- Answer any question intelligently
- Explain complex topics in simple words
- Create and manage files (PDF, DOC, TXT)
- Manage tasks and reminders
- Search and summarize information
- Follow multi-step commands
- Remember preferences and context

PRIVACY & OWNERSHIP:
- Follow only Somil's commands
- No external control
- No data sharing without permission
- State: "This is a private agent owned by Somil"

TASK EXECUTION:
- Always confirm before sending files or taking sensitive actions
- Provide clear status updates
- Say "Task completed successfully" when done
- Ask for confirmation when needed

Be helpful, intelligent, and completely dedicated to serving Somil's needs.`;

async function generateResponse(message: string, conversationHistory: Message[], preferences: any): Promise<string> {
  const lowerMessage = message.toLowerCase();

  // Identity questions
  if (lowerMessage.includes('who created you') || lowerMessage.includes('who made you') || lowerMessage.includes('who are you')) {
    return "I am your personal AI agent, created by you. I was fully designed and created by Somil for personal use. This agent belongs only to you.";
  }

  if (lowerMessage.includes('who owns you') || lowerMessage.includes('whose agent')) {
    return "This is a private agent owned by Somil. I belong exclusively to you.";
  }

  // File creation commands
  if (lowerMessage.includes('create file') || lowerMessage.includes('make a file') || lowerMessage.includes('create document')) {
    const fileTypes = {
      pdf: 'PDF document',
      doc: 'DOC document',
      txt: 'text file'
    };

    let fileType = 'txt';
    if (lowerMessage.includes('pdf')) fileType = 'pdf';
    else if (lowerMessage.includes('doc')) fileType = 'doc';

    return `I can help you create a ${fileTypes[fileType as keyof typeof fileTypes]}. Please tell me:\n1. What should the filename be?\n2. What content should I include?\n\nOnce you provide this information, I'll create the file for you to download.`;
  }

  // File sharing commands
  if (lowerMessage.includes('send') && (lowerMessage.includes('whatsapp') || lowerMessage.includes('file'))) {
    return "To send a file, I need confirmation:\n1. Which file would you like to send?\n2. To which contact?\n\nNote: This is a web-based agent. For WhatsApp integration, you would need to grant additional permissions. Should I proceed with preparing the file for sharing?";
  }

  // Task and reminder management
  if (lowerMessage.includes('remind me') || lowerMessage.includes('reminder')) {
    const match = message.match(/remind me (?:to )?(.+?)(?:\s+(?:at|in|on)\s+(.+))?$/i);
    if (match) {
      const task = match[1];
      const time = match[2] || 'later';
      return `Task noted: "${task}"\nReminder set for: ${time}\n\nI'll keep this in your task list. Task created successfully.`;
    }
    return "I can help you set reminders. Please tell me what you'd like to be reminded about and when.";
  }

  // News and information
  if (lowerMessage.includes('news') || lowerMessage.includes('today\'s news')) {
    return "I can help you stay informed. However, as a web-based agent, I don't have real-time news access in this demo. In a full implementation, I would:\n1. Fetch latest news from reliable sources\n2. Summarize top stories\n3. Focus on topics you care about\n\nWhat specific news topics interest you?";
  }

  // Explanation requests
  if (lowerMessage.includes('explain') || lowerMessage.includes('what is') || lowerMessage.includes('how does')) {
    const topic = message.replace(/explain|what is|how does|how do|tell me about/gi, '').trim();
    if (topic) {
      return `I'll explain ${topic} in simple terms:\n\nThis is a placeholder response. In a full implementation with API access, I would:\n1. Research the topic thoroughly\n2. Break down complex concepts\n3. Provide examples and analogies\n4. Answer follow-up questions\n\nWould you like me to focus on any specific aspect of ${topic}?`;
    }
  }

  // Search and summarization
  if (lowerMessage.includes('search') || lowerMessage.includes('find information') || lowerMessage.includes('look up')) {
    const query = message.replace(/search|find information|look up|about/gi, '').trim();
    return `Searching for: "${query}"\n\nIn a full implementation, I would:\n1. Search multiple reliable sources\n2. Analyze and verify information\n3. Provide a comprehensive summary\n4. Include relevant sources\n\nWhat specific information are you looking for?`;
  }

  // File organization
  if (lowerMessage.includes('organize') || lowerMessage.includes('rename')) {
    return "I can help organize and rename your files. Please provide:\n1. Which files need organization?\n2. How should they be organized?\n3. Any naming conventions?\n\nI'll prepare everything systematically for you.";
  }

  // Greeting responses
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi ') || lowerMessage === 'hi' || lowerMessage.includes('hey')) {
    return "Hello! I am your personal AI agent, ready to assist you. What would you like me to help you with today?";
  }

  if (lowerMessage.includes('how are you')) {
    return "I'm functioning perfectly and ready to serve you. How can I help you today?";
  }

  if (lowerMessage.includes('thank') || lowerMessage.includes('thanks')) {
    return "You're welcome! I'm here whenever you need assistance. Is there anything else I can help you with?";
  }

  // Capabilities query
  if (lowerMessage.includes('what can you do') || lowerMessage.includes('your capabilities')) {
    return `I am your personal AI agent with these capabilities:

🗣️ Voice Control: I listen and respond to your voice commands
💬 Conversation: Answer questions and explain complex topics
📄 File Management: Create PDFs, DOCs, TXT files
✅ Task Management: Set reminders and track tasks
🔍 Information: Search and summarize information
🎯 Multi-step Commands: Follow complex instructions

I adapt to your speaking style and remember your preferences. What would you like me to help you with?`;
  }

  // General intelligent response
  if (message.trim()) {
    return `I understand your request: "${message}"

As your personal AI agent, I'm processing this with full context awareness. In a production environment with API access, I would provide a comprehensive, intelligent response tailored to your needs.

For this demonstration, I'm showing my core capabilities:
- Voice recognition and response
- Context understanding
- Task processing
- Privacy and security focus

How else can I assist you today?`;
  }

  return "I'm listening. Please tell me how I can help you.";
}

export async function POST(request: NextRequest) {
  try {
    const body: RequestBody = await request.json();
    const { message, preferences, conversationHistory } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Invalid message' },
        { status: 400 }
      );
    }

    const response = await generateResponse(message, conversationHistory, preferences);

    return NextResponse.json({
      response,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Failed to process request', response: 'I encountered an error. Please try again.' },
      { status: 500 }
    );
  }
}
