import { NextRequest } from 'next/server';
import { progress } from '@campus-plus/sim';
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams,
    start = Number(sp.get('start')),
    eta = Number(sp.get('eta')),
    speed = Number(sp.get('speed'));
  if (
    !Number.isSafeInteger(start) ||
    start <= 0 ||
    !Number.isInteger(eta) ||
    eta <= 0 ||
    eta > 90 ||
    ![1, 10, 30, 60].includes(speed)
  )
    return new Response('Invalid playback', { status: 400 });
  let timer: ReturnType<typeof setTimeout>;
  const stream = new ReadableStream({
    start(controller) {
      const emit = () => {
        const event = progress(start, eta, speed, Date.now());
        controller.enqueue(new TextEncoder().encode('data: ' + JSON.stringify(event) + '\n\n'));
        if (!event.remaining || req.signal.aborted) controller.close();
        else timer = setTimeout(emit, 1000);
      };
      emit();
    },
    cancel() {
      clearTimeout(timer);
    },
  });
  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' },
  });
}
