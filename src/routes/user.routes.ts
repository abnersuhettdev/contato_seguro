import { Router } from 'express';

import * as userController from '../controllers/user.controller';
import { validate } from '../middlewares/validate.middleware';
import {
  createUserSchema,
  updateUserSchema,
  userIdParamSchema,
} from '../validations/user.validation';

const router = Router();

router.post('/', validate(createUserSchema), userController.createUser);
router.get('/', userController.listUsers);
router.get('/:id', validate(userIdParamSchema), userController.getUserById);
router.put('/:id', validate(updateUserSchema), userController.updateUser);
router.delete('/:id', validate(userIdParamSchema), userController.deleteUser);

export { router as userRouter };
