/** Gallery examples for loading, empty, error and message states. */
import { Button } from '../components/button.tsx';
import { MessageState } from '../components/message-state.tsx';
import { Notice } from '../components/notice.tsx';
import { Skeleton } from '../components/skeleton.tsx';
import { GallerySection } from './gallery-section.tsx';

export function FeedbackExamples() {
  return (
    <>
      <GallerySection title="Notices">
        <div className="flex w-full max-w-md flex-col gap-3">
          <Notice>Information about this page.</Notice>
          <Notice tone="warning">Something needs attention soon.</Notice>
          <Notice tone="danger">Something failed. Try again.</Notice>
        </div>
      </GallerySection>
      <GallerySection title="Loading">
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      </GallerySection>
      <GallerySection title="Empty and error">
        <div className="flex-1 rounded-lg border border-line">
          <MessageState
            title="No people found"
            description="Nobody matches this search."
            action={<Button>Clear search</Button>}
          />
        </div>
        <div className="flex-1 rounded-lg border border-line">
          <MessageState
            role="alert"
            title="This list did not load"
            description="Check your connection and try again."
            action={<Button>Try again</Button>}
          />
        </div>
      </GallerySection>
    </>
  );
}
