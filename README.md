# Prime Number Checker

A web-based Prime Number Checker built with JavaScript and Node.js. It allows users to check whether a number is prime, factorize numbers, and find the next or previous prime number.

The application supports very large integers using JavaScript's `BigInt`.

## Features

- **Prime Number Checker:** Determine whether a number is prime or composite.
- **Number Factorization:** Break down a number into its prime factors.
- **Next Prime:** Find the next prime number after a given number.
- **Previous Prime:** Find the previous prime number before a given number.
- **Batch Prime Checking:** Check multiple numbers through the API.
- **Prime Numbers in a Range:** Generate prime numbers within a specified range.
- **Large Number Support:** Handle large integers using `BigInt`.
- **REST API:** Provides backend endpoints for prime number operations.

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Testing
- Node.js built-in test runner

## Project Structure

```text
prime-checker/
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── src/
│   ├── server.js
│   └── primes.js
│
├── tests/
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate into the project folder

```bash
cd prime-checker
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

Example:

```env
PORT=3000
```

### 5. Start the application

```bash
npm start
```

### 6. Open the application

Visit:

```text
http://localhost:3000
```

If port 3000 is already occupied, configure another available port in your `.env` file.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check server status |
| GET | `/api/is-prime/:n` | Check whether a number is prime |
| POST | `/api/is-prime/batch` | Check multiple numbers |
| GET | `/api/factorize/:n` | Find prime factors |
| GET | `/api/next-prime/:n` | Find the next prime |
| GET | `/api/prev-prime/:n` | Find the previous prime |
| GET | `/api/primes?from=2&to=100` | Generate primes within a range |

## Running Tests

Run the automated tests using:

```bash
npm test
```

## Development Mode

To start the application in development mode with automatic server restarting:

```bash
npm run dev
```

## Example

Check whether 17 is a prime number:

```text
GET /api/is-prime/17
```

Example response:

```json
{
  "input": "17",
  "isPrime": true,
  "certainty": "proven",
  "method": "Miller-Rabin"
}
```

## SADIK

Created as a JavaScript and Node.js development project.

## License

This project is licensed under the MIT License.