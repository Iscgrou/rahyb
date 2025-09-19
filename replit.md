# RAH-YAB Strategic AI Assistant

## Overview

RAH-YAB is a sophisticated AI-powered strategic assistant designed specifically for anti-censorship technology analysis and solution engineering. The system operates on two core principles: adversarial mindset and anti-fragility. It provides deep analysis of proxy protocols like V2Ray, Xray, and management panels like Marzban, delivering comprehensive solutions that become stronger under pressure rather than breaking.

The application is built as a full-stack web platform where users can submit complex queries about circumvention technologies and receive detailed strategic analysis including executive summaries, engineered solutions, evidence dossiers, red team analysis, and visual data representations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack Query for server state management
- **Routing**: Wouter for client-side routing
- **Real-time Updates**: WebSocket integration for live processing status
- **RTL Support**: Built-in right-to-left text direction support for Persian/Arabic content

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with WebSocket support for real-time communications
- **Processing Engine**: Multi-phase analysis pipeline with parallel data mining capabilities
- **Session Management**: Express sessions with PostgreSQL session store
- **Error Handling**: Centralized error handling middleware

### Data Storage Solutions
- **Primary Database**: PostgreSQL with Drizzle ORM
- **Schema Design**: Normalized tables for users, queries, query results, and sources
- **Connection**: Neon serverless PostgreSQL for cloud deployment
- **Migrations**: Drizzle Kit for database schema management
- **Storage Strategy**: In-memory fallback storage for development/testing

### Authentication and Authorization
- **User Management**: Username/password authentication system
- **Session Storage**: PostgreSQL-backed sessions with connect-pg-simple
- **Security**: Password hashing and session-based authentication
- **Authorization**: User-scoped query access and results

### Processing Pipeline Architecture
The core RAH-YAB engine implements a sophisticated five-phase processing pipeline:

1. **Query Deconstruction**: Analyzes user input to extract technical requirements and implicit goals
2. **Knowledge Base Querying**: Searches internal knowledge base of protocols, tools, and solutions
3. **Parallelized Data Mining**: Performs deep web scraping and analysis when deep search is enabled
4. **Information Synthesis**: Combines all gathered data into coherent analysis
5. **Iterative Reasoning**: Applies multiple reasoning cycles based on search depth level

Each phase supports real-time status broadcasting via WebSockets, allowing users to monitor processing progress.

## External Dependencies

### AI and Language Models
- **Google Gemini API**: Primary AI engine using both Gemini 2.5 Pro and Flash models
- **Structured Generation**: JSON schema-based response formatting for consistent outputs
- **Dual Model Strategy**: Pro model for complex analysis, Flash model for rapid responses

### Web Scraping and Data Mining
- **Puppeteer**: Headless browser automation for deep web scraping and dynamic content extraction
- **Data Sources**: GitHub repositories, technical forums, and documentation sites
- **Content Analysis**: Automated relevance scoring and source verification

### Database and Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting with automatic scaling
- **Drizzle ORM**: Type-safe database operations and query building
- **Environment Configuration**: Separate development and production configurations

### Development and Deployment
- **Vite**: Fast development server and optimized production builds
- **TypeScript**: Full type safety across frontend and backend
- **ESBuild**: Backend bundling for production deployment
- **Replit Integration**: Development environment plugins and error handling

### UI and Styling Dependencies
- **Radix UI Primitives**: Accessible, unstyled UI component primitives
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **Lucide React**: Modern icon library with extensive icon set
- **Class Variance Authority**: Type-safe component variant management

The architecture is designed for scalability and maintainability, with clear separation of concerns between data processing, user interface, and external integrations. The system can handle complex multi-stage analysis while providing real-time feedback to users through WebSocket connections.