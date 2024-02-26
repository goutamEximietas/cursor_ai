
import { Candidates } from '../models/Candidates.models';
// import Repository from '../repository';

// class CandidateRepository implements Repository<Candidates, string> {
class CandidateRepository{
  public candidates: Candidates[] = [];
  read(): Candidates[] {
    return this.candidates;
  }
  readById(candidateID: string): Candidates | undefined {
    return this.candidates.find((req) => req.candidateID === candidateID);
    // throw new Error('Method not implemented.');
  }
  create(entity: Candidates): Candidates {
    // database entry
    this.candidates.push(entity);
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

