import { Kafka, Producer, Consumer, logLevel } from 'kafkajs';
import { ENV } from './env.js';
import { logger } from './logger.js';

export const kafka = new Kafka({
  clientId: ENV.KAFKA_CLIENT_ID,
  brokers: ENV.KAFKA_BROKERS,
  logLevel: logLevel.NOTHING
});

let producer: Producer | null = null;

export const TOPICS = {
  INGEST: `${ENV.KAFKA_TOPIC_PREFIX}products.ingest`,
  ENRICH: `${ENV.KAFKA_TOPIC_PREFIX}products.enrich`,
  ENRICH_DLQ: `${ENV.KAFKA_TOPIC_PREFIX}products.enrich.dlq`,
  INDEX: `${ENV.KAFKA_TOPIC_PREFIX}products.index`,
  SEARCH_EVENTS: `${ENV.KAFKA_TOPIC_PREFIX}search.events`
};

export const CONSUMER_GROUPS = {
  INGEST: 'qc-ingest',
  ENRICH: 'qc-enrich',
  INDEX: 'qc-index',
  ANALYTICS: 'qc-analytics'
};

export async function getKafkaProducer(): Promise<Producer> {
  if (!producer) {
    producer = kafka.producer();
    await producer.connect();
    logger.info('Kafka Producer connected');
  }
  return producer;
}

export function createKafkaConsumer(groupId: string): Consumer {
  return kafka.consumer({ groupId });
}

export async function ensureKafkaTopics(): Promise<void> {
  const admin = kafka.admin();
  try {
    await admin.connect();
    const existing = await admin.listTopics();
    const required = Object.values(TOPICS);
    const toCreate = required
      .filter(t => !existing.includes(t))
      .map(topic => ({ topic, numPartitions: 3, replicationFactor: 1 }));

    if (toCreate.length > 0) {
      await admin.createTopics({ topics: toCreate });
      logger.info({ topics: toCreate.map(t => t.topic) }, 'Created Jaldi V2 Kafka topics');
    }
  } catch (err: any) {
    logger.warn({ err: err.message }, 'Kafka admin topic check warning (will proceed)');
  } finally {
    await admin.disconnect().catch(() => {});
  }
}
