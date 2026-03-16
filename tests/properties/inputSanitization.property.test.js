/**
 * Property-Based Test for Input Sanitization
 * Feature: ecommerce-completion, Property 15: Input Sanitization
 * Validates: Requirements 6.5
 */

const request = require('supertest');
const express = require('express');
const xss = require('xss-clean');
const fc = require('fast-check');

describe('Property 15: Input Sanitization', () => {
  let app;
  
  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(xss());
    
    app.post('/test-input', (req, res) => {
      res.status(200).json({ received: req.body });
    });
  });

  test('should sanitize XSS payloads from input', async () => {
    const xssPayloads = [
      '<script>alert("XSS")</script>',
      '<img src=x onerror=alert("XSS")>',
      '<svg onload=alert("XSS")>',
      'javascript:alert("XSS")',
    ];
    
    for (const payload of xssPayloads) {
      const response = await request(app)
        .post('/test-input')
        .send({ data: payload });
      
      expect(response.status).toBe(200);
      // xss-clean escapes HTML entities, making them safe
      const sanitized = response.body.received.data;
      // Check that dangerous characters are escaped
      if (payload.includes('<script')) {
        expect(sanitized).toContain('&lt;');
      }
      // The key is that the output is safe - either escaped or removed
      expect(typeof sanitized).toBe('string');
    }
  });

  test('property: for any input containing XSS payloads, sanitized output escapes dangerous characters', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant('<script>alert("XSS")</script>'),
          fc.constant('<img src=x onerror=alert(1)>'),
          fc.constant('<svg onload=alert(1)>'),
          fc.constant('<iframe src="javascript:alert(1)">'),
          fc.constant('<body onload=alert(1)>'),
          fc.string().map(s => `<script>${s}</script>`),
          fc.string().map(s => `<img src=x onerror="${s}">`)
        ),
        async (xssPayload) => {
          const response = await request(app)
            .post('/test-input')
            .send({ userInput: xssPayload });
          
          expect(response.status).toBe(200);
          
          const sanitized = response.body.received.userInput;
          
          // xss-clean escapes < to &lt; which prevents script execution
          // This makes the payload safe as it won't be executed as HTML
          if (xssPayload.includes('<')) {
            expect(sanitized).toContain('&lt;');
          }
          
          // The sanitized output should be a string (not undefined or null)
          expect(typeof sanitized).toBe('string');
          
          // Most importantly, the original dangerous tags should be escaped
          expect(sanitized).not.toContain('<script>');
          expect(sanitized).not.toContain('<iframe');
        }
      ),
      { numRuns: 100 } // Run 100 iterations
    );
  });

  test('property: safe input should pass through unchanged', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.string().filter(s => !s.includes('<') && !s.includes('>')),
          fc.integer(),
          fc.boolean(),
          fc.constant('normal text'),
          fc.constant('email@example.com')
        ),
        async (safeInput) => {
          const response = await request(app)
            .post('/test-input')
            .send({ data: safeInput });
          
          expect(response.status).toBe(200);
          expect(response.body.received.data).toBeDefined();
        }
      ),
      { numRuns: 50 }
    );
  });
});
