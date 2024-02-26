import { User } from '../models/User.models';
import Repository from '../repository';

let arr: any[]=[{ email: 'debasis.das@eximietas.design', role: 'HIRING_MANAGER',token:[""] }];
// let arr: any[]=[{ email: 'debasis.das@eximietas.design', role: 'FINANCE',token:[""] }];

class UserRepository implements Repository<User, string> {
  read(): User[] {
    return arr[0]
  }
  readById(email: string): User | undefined {
  const user=arr.filter(obj=>obj.email===email);
  return user[0];
  }

  create(entity: User): User {
    // database entry
    arr.push(entity);
    return entity;
  }
  update(entity: User): User {
    return entity
  }
  delete(entity: User): User {
    throw new Error('Method not implemented.');
  }
}

export default UserRepository;