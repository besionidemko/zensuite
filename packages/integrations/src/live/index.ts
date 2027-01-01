/** Carries live messages from any program to all running copies of the API, through Redis. */
import type { Redis } from 'ioredis';
import type { LiveMessage } from '@zensuite/contracts';

type Logger = { error: (details: object, message: string) => void };

/** Redis adds the key prefix to keys but not to channels, so it is added here. */
const channelOf = (redis: Redis) => `${redis.options.keyPrefix ?? ''}live-messages`;

/** The change itself is already stored, so a failure only means browsers find out later. */
export function createPublisher(redis: Redis, log: Logger) {
  const channel = channelOf(redis);
  return (message: LiveMessage) => {
    redis.publish(channel, JSON.stringify(message)).catch((error: unknown) => {
      log.error({ err: error }, 'A live message was not sent');
    });
  };
}

export async function subscribeToMessages(
  redis: Redis,
  receive: (message: LiveMessage) => void,
  log: Logger,
) {
  // A connection that subscribes can do nothing else, so it gets its own.
  const subscriber = redis.duplicate({ maxRetriesPerRequest: null });
  subscriber.on('error', (error) => log.error({ err: error }, 'Live messages are interrupted'));
  subscriber.on('message', (_channel, text) => {
    // Only the publisher above writes to this channel.
    receive(JSON.parse(text) as LiveMessage);
  });
  await subscriber.subscribe(channelOf(redis));
  return () => {
    subscriber.disconnect();
  };
}
