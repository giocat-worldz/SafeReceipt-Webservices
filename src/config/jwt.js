import jwt from 'jsonwebtoken';
import { config } from './env.js';

export const jwtConfig = {
  accessTokenSecret: config.jwt.accessTokenSecret,
  refreshTokenSecret: config.jwt.refreshTokenSecret,
  accessTokenExpiry: config.jwt.accessTokenExpiry,
  refreshTokenExpiry: config.jwt.refreshTokenExpiry
};

export const generateAccessToken = (payload) => {
  return jwt.sign(payload, jwtConfig.accessTokenSecret, {
    expiresIn: jwtConfig.accessTokenExpiry
  });
};

export const generateRefreshToken = (payload) => {
  return jwt.sign(payload, jwtConfig.refreshTokenSecret, {
    expiresIn: jwtConfig.refreshTokenExpiry
  });
};

export const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, jwtConfig.accessTokenSecret);
  } catch (error) {
    throw new Error('Invalid access token');
  }
};

export const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, jwtConfig.refreshTokenSecret);
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};
