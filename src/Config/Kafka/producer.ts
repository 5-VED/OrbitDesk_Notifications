import { Kafka, Producer, Admin } from 'kafkajs';
import logger from "../Logger";

const kafka = new Kafka({
  clientId: 'my-app',
  brokers: ['localhost:9092'],
});

class KafkaProducer {
  private producer: Producer;
  private admin: Admin;

  constructor() {
    this.producer = kafka.producer();
    this.admin = kafka.admin();
  }

  async connect() {
    try {
      await this.producer.connect();
      logger.info("Kafka Producer connected");
    } catch (error) {
      logger.error("Error connecting Kafka Producer", error);
    }
  }

  async send(topic: string, message: any) {
    try {
      console.log('=========== message ', message)
      // Ensure specific structure if needed, or simply stringify
      await this.producer.send({
        topic,
        messages: [{ value: JSON.stringify(message) }],
      });
    } catch (error) {
      logger.error(`Error sending message to topic ${topic}`, error);
    }
  }

  async setupNotificationBindings() {
    // No-op or topic creation logic if needed
    try {
      await this.admin.connect();
      // Setup topics if necessary
      await this.admin.disconnect();
      await this.connect();
    } catch (error) {
      logger.error("Error setting up notification bindings", error);
    }
  }
}

export default new KafkaProducer();