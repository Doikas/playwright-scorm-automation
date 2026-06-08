# SCORM Automation Framework

A configurable browser automation framework built with Playwright and Node.js for interacting with SCORM-based learning platforms.

This project demonstrates advanced browser automation techniques including authentication workflows, session management, iframe interaction, scheduled execution, state persistence, and graceful shutdown handling.

## Why I Built This

Many learning platforms rely on complex browser interactions involving authentication flows, nested navigation structures, iframe-based content, and session expiration mechanisms.

The purpose of this project was to explore and implement reliable automation patterns for:

- Browser automation
- Authentication handling
- Session lifecycle management
- Scheduled task execution
- Resilient UI interaction
- Long-running automated workflows

## Features

| Feature                 | Description                                |
| ----------------------- | ------------------------------------------ |
| Authentication Workflow | Automated login and navigation process     |
| Session Management      | Keeps sessions active and handles timeouts |
| Progress Persistence    | Configurable save and recovery workflow    |
| Scheduled Execution     | Automatic startup at predefined times      |
| Iframe Interaction      | Handles SCORM content embedded in iframes  |
| Popup Handling          | Detects and responds to modal dialogs      |
| Graceful Shutdown       | Preserves application state before exit    |
| Headless Execution      | Supports background operation              |
| Configurable Selectors  | Easily adaptable to different environments |

## Technical Highlights

### Playwright Browser Automation

- Page navigation
- Element interaction
- Dynamic content handling
- Wait strategies
- Timeout management

### State Management

- Session tracking
- Progress persistence
- Recovery workflows
- Runtime configuration

### Reliability Features

- Error handling
- Retry logic
- Graceful exits
- Automated recovery flows

### Scheduling

- Time-based execution
- Runtime limits
- Automatic start and stop behavior

## Technology Stack

- Node.js
- Playwright
- JavaScript (ES2020)

## Installation

```bash
git clone https://github.com/Doikas/playwright-scorm-automation

cd playwright-scorm-automation

npm install

npx playwright install
```

## Configuration

The framework is configured through a centralized configuration object and selector mapping system, making it adaptable to different SCORM implementations and Moodle-based environments.

Key configuration areas include:

- Authentication settings
- Navigation targets
- Runtime scheduling
- Session management intervals
- Browser execution mode
- UI selectors

## Architecture

```text
Configuration
      │
      ▼
Authentication
      │
      ▼
Navigation Layer
      │
      ▼
SCORM Interaction Layer
      │
      ├── Session Management
      ├── Progress Tracking
      ├── Popup Handling
      └── Scheduled Execution
      │
      ▼
Graceful Shutdown
```

## Skills Demonstrated

- JavaScript Development
- Node.js
- Playwright
- Browser Automation
- DOM Manipulation
- Asynchronous Programming
- Process Scheduling
- Error Handling
- Software Configuration
- Automation Engineering

## Future Improvements

- External configuration files
- Multi-course support
- Logging and reporting
- Docker deployment
- CI/CD integration
- Automated testing
- Plugin-based selector management

## Disclaimer

This project is intended as a software engineering and browser automation demonstration.

Users are responsible for ensuring that any use of the software complies with the policies and requirements of the platforms with which it interacts.

## License

MIT
