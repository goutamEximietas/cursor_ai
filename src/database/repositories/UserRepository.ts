
import { User, UserAttributes } from '../models/User.models';

import Repository from '../repository';

class UserRepository implements Repository<UserAttributes, string> {
  read(): Promise<UserAttributes[]|undefined> {
    throw new Error('Method not implemented.');
  }
  async readById(email: string): Promise<UserAttributes | undefined> {
    const user = await User.findOne({ where: { email } });
    // If user is found, return it
    if (user) {
      return user.toJSON() as UserAttributes;
    } else {
      return undefined;
    }
  }
  create(entity: UserAttributes): Promise<UserAttributes> {
    throw Error('Not Implemented')
  }
  async update(entity: UserAttributes): Promise<UserAttributes | undefined> {
    const user = await User.findOne({ where: { email:entity.email } });
    (user as any).token = entity.token;
    user?.save();
    if (user) {
      return user.toJSON() as UserAttributes;
    } else {
      return undefined;
    }
  }
  delete(entity: UserAttributes): UserAttributes {
    throw new Error('Method not implemented.');
  }
}

export default UserRepository;