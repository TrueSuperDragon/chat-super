import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  public getHealth(): { ok: boolean; service: string } {
    return {
      ok: true,
      service: 'chat-im-server',
    };
  }
}
