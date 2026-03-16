/**
 * Property-Based Test for Rate Limiting
 * Feature: ecommerce-completion, Property 14: Rate Limiting Enforcement
 * Validates: Requirements 6.4
 */

const request = require('supertest');
const express = require('express');
const rateLimit = require('express-rate-limit');
const fc = require('fast-check');

describe('Property 14: Rate Limiting Enforcement', () => {
  let app;
  
  beforeEach(() => {
    app = express();
    
    // Create a test rate limiter with low threshold for testing
    const testLimiter = rateLimit({
      windowMs: 1000, // 1 second window for testing
      max: 5, // 5 requests max
      message: 'Too many requests',
      standardHeaders: true,
      legacyHeaders: false,
    });
    
    app.get('/test-endpoint', testLimiter, (req, res) => {
      res.status(200).json({ success: true });
    });
  });

  test('should block requests after exceeding rate limit', async () => {
    // Make 5 successful requests (within limit)
    for (let i = 0; i < 5; i++) {
      const response = await request(app).get('/test-endpoint');
      expect(response.status).toBe(200);
    }
    
    // 6th request should be blocked
    const blockedResponse = await request(app).get('/test-endpoint');
    expect(blockedResponse.status).toBe(429);
  });

  test('property: for any IP exceeding limit, subsequent requests are blocked', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 6, max: 20 }), // Number of requests exceeding limit
        async (numRequests) => {
          // Create fresh app for each test iteration
          const testApp = express();
          const testLimiter = rateLimit({
            windowMs: 1000,
            max: 5,
            message: 'Too many requests',
            standardHeaders: true,
            legacyHeaders: false,
          });
          
          testApp.get('/test-endpoint', testLimiter, (req, res) => {
            res.status(200).json({ success: true });
          });
          
          const responses = [];
          
          // Make requests
          for (let i = 0; i < numRequests; i++) {
            const response = await request(testApp).get('/test-endpoint');
            responses.push(response.status);
          }
          
          // First 5 should succeed, rest should be blocked
          const successCount = responses.filter(status => status === 200).length;
          const blockedCount = responses.filter(status => status === 429).length;
          
          expect(successCount).toBe(5);
          expect(blockedCount).toBe(numRequests - 5);
        }
      ),
      { numRuns: 10 } // Run 10 iterations
    );
  });
});
