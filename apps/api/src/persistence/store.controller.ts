import { Body, Controller, Get, Headers, Param, Put } from '@nestjs/common';
import { CloudTwinStoreV2 } from '@language-tutor/shared-types';
import { StoreService } from './store.service';

@Controller('cloudtwin/store')
export class StoreController {
  constructor(private readonly stores: StoreService) {}

  @Get(':userId') load(@Param('userId') userId: string, @Headers('x-cloudtwin-client-key') clientKey?: string) {
    return this.stores.load(userId, clientKey || '');
  }

  @Put(':userId') save(@Param('userId') userId: string, @Headers('x-cloudtwin-client-key') clientKey: string | undefined, @Body() store: CloudTwinStoreV2) {
    return this.stores.save(userId, clientKey || '', store);
  }
}
