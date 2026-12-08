import { ValidatorConstraint } from 'class-validator';
import type { ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({
  name: 'videoYoutube',
  async: false,
})
export class VideoYoutubeValidator
  implements ValidatorConstraintInterface
{
  validate(value: unknown): boolean {
    if (typeof value !== 'string' || value.length > 2048) {
      return false;
    }

    try {
      const url = new URL(value);

      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password ||
        url.port
      ) {
        return false;
      }

      let videoId: string | null = null;

      if (url.hostname === 'youtu.be') {
        const coincidencia = url.pathname.match(
          /^\/([A-Za-z0-9_-]{11})\/?$/,
        );

        videoId = coincidencia?.[1] ?? null;
      } else if (
        ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(
          url.hostname,
        )
      ) {
        if (url.pathname === '/watch') {
          videoId = url.searchParams.get('v');
        } else {
          const coincidencia = url.pathname.match(
            /^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/,
          );

          videoId = coincidencia?.[1] ?? null;
        }
      }

      return (
        videoId !== null &&
        /^[A-Za-z0-9_-]{11}$/.test(videoId)
      );
    } catch {
      return false;
    }
  }

  defaultMessage(): string {
    return 'El video debe ser un enlace HTTPS válido de un video de YouTube.';
  }
}