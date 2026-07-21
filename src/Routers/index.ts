import { IRoutes } from '@/Common/interfaces/IRoutes';

import logger from '../Config/Logger';
import { Application, Router } from 'express';

export class IndexRoute implements IRoutes {
    public router = Router({ mergeParams: true });
    constructor(app: Application) {
        this.initializeRoutes(app);
    }

    private initializeRoutes(app: Application) {
        logger.info('Routes initiated...');
    }
}
