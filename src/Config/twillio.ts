import { config } from './config';
import twilio from 'twilio';

const client = twilio(config.twillio.TWILIO_ACCOUNT_SID as string, config.twillio.TWILIO_AUTH_TOKEN as string);

module.exports = client