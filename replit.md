# Red Team Automation Platform

## Overview

This is a comprehensive red team automation platform built as a full-stack web application for security professionals. The platform provides automated vulnerability scanning, site discovery, browser automation, and comprehensive reporting capabilities. It features a modern React-based floating panel interface that can be embedded into target websites for real-time security assessment.

The application is designed for penetration testers and security researchers who need automated tooling to identify vulnerabilities, discover hidden resources, and generate professional reports for clients.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development tooling
- **UI Framework**: Shadcn/UI components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom dark theme and CSS variables
- **State Management**: React Query (TanStack Query) for server state and React Context for global application state
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: Custom WebSocket hook for live updates during scans

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful endpoints with WebSocket support for real-time updates
- **Session Management**: In-memory storage with planned PostgreSQL integration via Drizzle ORM
- **Service Layer**: Modular services for vulnerability scanning, site discovery, browser automation, and report generation

### Data Storage Solutions
- **ORM**: Drizzle ORM configured for PostgreSQL with type-safe schema definitions
- **Database**: PostgreSQL (via Neon serverless) for persistent data storage
- **Schema**: Comprehensive tables for users, scan sessions, vulnerabilities, discovery results, and automation tasks
- **Migrations**: Drizzle-kit for database schema management and versioning

### Authentication and Authorization
- **Current**: Basic session-based authentication structure in place
- **Planned**: User management with secure password hashing and session storage
- **Session Storage**: PostgreSQL session store with connect-pg-simple

### Core Security Modules
- **Vulnerability Scanner**: Multi-threaded scanning engine supporting XSS, SQL injection, CSRF, directory traversal, and custom payload injection
- **Site Discovery**: Intelligent crawling and enumeration of URLs, JavaScript resources, shadow DOM elements, and global variables
- **Browser Automation**: Headless browser automation for complex security testing scenarios
- **Export System**: Professional report generation with multiple formats (JSON, CSV, HTML) and data sanitization

### Real-time Features
- **WebSocket Integration**: Live updates for scan progress, vulnerability discoveries, and system status
- **Broadcasting System**: Multi-client notification system for collaborative security testing
- **Progress Tracking**: Real-time statistics and metrics updates during active scans

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL database connectivity
- **drizzle-orm** & **drizzle-kit**: Type-safe ORM with migration tooling
- **express**: Web application framework for API endpoints
- **ws**: WebSocket implementation for real-time communication

### Frontend Libraries
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui**: Headless UI component primitives for accessibility
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Type-safe variant API for component styling
- **wouter**: Minimalist routing library

### Development Tools
- **vite**: Frontend build tool and development server
- **typescript**: Type safety and developer experience
- **tsx**: TypeScript execution for Node.js development
- **esbuild**: Fast bundling for production builds

### Replit Integration
- **@replit/vite-plugin-runtime-error-modal**: Development error handling
- **@replit/vite-plugin-cartographer**: Code navigation and mapping
- **@replit/vite-plugin-dev-banner**: Development environment indicators

The architecture supports both development and production deployment with proper error handling, logging, and monitoring capabilities built into the Express middleware stack.