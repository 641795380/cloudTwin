import { Module } from '@nestjs/common';
import { databaseProvider } from './database.provider';
import { StoreController } from './store.controller';
import { StoreService } from './store.service';

@Module({ controllers: [StoreController], providers: [databaseProvider, StoreService], exports: [databaseProvider] })
export class PersistenceModule {}
