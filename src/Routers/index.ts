import { IRoutes } from '@/Common/interfaces/IRoutes';

import logger from '../Config/Logger';
import { Application, Router } from 'express';

export class IndexRoute implements IRoutes {
    public router = Router({ mergeParams: true });
    constructor(app: Application) {
        this.initializeRoutes(app);
    }

    private initializeRoutes(app: Application) {
        // Notification service doesn't expose user endpoints
        // All user management is handled by the Backend service

        logger.info('Routes initiated...');
    }
}
