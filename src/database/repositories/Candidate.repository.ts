import { Candidates } from '../models/Candidates.models';
import Repository from '../repository';

class CandidateRepository implements Repository<Candidates, string> {
  public candidates: Candidates[] = [];
  read(): Candidates[] {
    throw new Error('Method not implemented.');
  }
  readById(id: string): Candidates | undefined {
    throw new Error('Method not implemented.');
  }
  create(entity: Candidates): Candidates {
    // database entry
    const newCandidate: Candidates = {
    candidateID: entity.candidateID,
    name: entity.name,
    email: entity.email,
    phone: entity.phone,
    currentCTC: entity.currentCTC,
    expectedCTC: entity.expectedCTC,
    noticePeriod: entity.noticePeriod,
    resumeFileKey: entity.resumeFileKey,
    isValid: entity.isValid,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
    createdBy: entity.createdBy,
    };

    // Add the new candidate to the candidates array
    this.candidates.push(newCandidate);
    console.log(this.candidates);
    return entity;
  }
  update(entity: Candidates): Candidates {
    throw new Error('Method not implemented.');
  }
  delete(entity: Candidates): Candidates {
    throw new Error('Method not implemented.');
  }
}

export default CandidateRepository;
// export class CandidateRepository {
//   //With a demo data
//    candidates: any[] = [
//     {
//       name: "John Doe",
//       email: "johndoe@gmail.com",
//       phone: "9812345670",
//       currentCTC: 100000,
//       expectedCTC: 120000,
//       noticePeriod: 2,
//       isValid: true
//     }
//   ];

// }
