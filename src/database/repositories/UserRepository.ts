import { User } from '../models/User.models';
import Repository from '../repository';

let arr: any[]=[{ email: 'ganesh.behera@eximietas.design', role: 'CEO',token:["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImdhbmVzaC5iZWhlcmFAZXhpbWlldGFzLmRlc2lnbiIsInJvbGUiOiJDRU8iLCJpYXQiOjE3MDg1ODI0NzgsImV4cCI6MTcwODU4OTY3OH0.jJO3XG1_Xr9vdcEA_Iho-mReQCazKTWOIsLvlpZlcnc"] }];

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