import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import logger from "../Logger";

const kafka = new Kafka({
  clientId: 'my-app',
  brokers: ['localhost:9092'],
});

class KafkaConsumer {
  private consumer: Consumer;

  constructor() {
    this.consumer = kafka.consumer({ groupId: 'my-group' });
  }

  async consumeFromQueue(topic: string, callback: (message: any) => Promise<void>) {
    try {
      await this.consumer.connect();
      logger.info(`Connected to Kafka Consumer for topic: ${topic}`);
      await this.consumer.subscribe({ topic, fromBeginning: true });

      await this.consumer.run({
        eachMessage: async ({ topic: _topic, partition, message }: EachMessagePayload) => {
          try {
            const value = message.value?.toString();
            if (value) {
              const parsedMessage = JSON.parse(value);
              await callback(parsedMessage);
            }
          } catch (error) {
            logger.error(`Error processing message from topic ${_topic}`, error);
          }
        },
      });
    } catch (error) {
      logger.error(`Error in Kafka Consumer for topic ${topic}`, error);
      // Depending on requirements, we might want to rethrow or handle differently
    }
  }
}

export default new KafkaConsumer();
