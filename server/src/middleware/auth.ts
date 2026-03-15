import type { APIGatewayProxyEvent } from 'aws-lambda';
import { verifyToken, type JwtPayload } from '../utils/jwt';

export function getAuthUser(event: APIGatewayProxyEvent): JwtPayload {
  const authHeader = event.headers?.Authorization || event.headers?.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '');

  if (!token) throw new Error('No token provided');

  return verifyToken(token);
}
