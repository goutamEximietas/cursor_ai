import { User, UserAttributes } from '../models/User.models';
import Repository from '../repository';

let arr: any[]=[{ email: 'debasis.das@eximietas.design', role: 'HIRING_MANAGER',token:[""] }];
// let arr: any[]=[{ email: 'debasis.das@eximietas.design', role: 'FINANCE',token:[""] }];

class UserRepository implements Repository<UserAttributes, string> {
  read(): UserAttributes[] {
    return arr[0]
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
  create(entity: UserAttributes): UserAttributes {
    // database entry
    arr.push(entity);
    return entity;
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