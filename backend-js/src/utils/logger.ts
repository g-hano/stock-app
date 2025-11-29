import winston from 'winston';
import { AppDataSource } from '../config/database';
import { SystemLog } from '../entities/SystemLog';

// Winston logger for file/console logging
export const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: '../logs/logistics_system.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Log event to database (mirrors Python log_event function)
export async function logEvent(
  level: string,
  category: string,
  action: string,
  message: string,
  userId: number | null = null
): Promise<void> {
  try {
    const logRepository = AppDataSource.getRepository(SystemLog);
    const log = logRepository.create({
      level,
      category,
      action,
      message,
      userId,
      timestamp: new Date()
    });
    await logRepository.save(log);

    // Also log to winston
    logger.log(level.toLowerCase(), `[${category}] ${action}: ${message}`, { userId });
  } catch (error) {
    logger.error('Failed to save log to database:', error);
  }
}





