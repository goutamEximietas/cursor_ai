import { IClients } from '../models/client';
import Repository from '../repository';
import { clientStatus } from '../../utils/constants.utils';
const { Client } = require('../modelDefinitions');

class ClientRepository implements Repository<IClients, string> {
  async read(): Promise<IClients[] | undefined> {
    // throw new Error('Method not implemented.');
    return await Client.findAll({
      where: { clientStatus: clientStatus.ACTIVE },
      order: [['client', 'ASC']],
    });
  }
  readById(id: string): Promise<IClients | undefined> {
    throw new Error('Method not implemented.');
  }
  update(entity: IClients): Promise<IClients | undefined> {
    throw new Error('Method not implemented.');
  }
  async readByClient(client: string): Promise<IClients | undefined> {
    // throw new Error('Method not implemented.');
    return await Client.findOne({
      where: { client, clientStatus: clientStatus.ACTIVE },
    });
  }
  async create(entity: IClients): Promise<IClients | undefined> {
    throw new Error('Method not implemented.');
  }
  async createOne(
    entity: IClients,
    transaction: any,
  ): Promise<IClients | undefined> {
    // throw new Error('Method not implemented.');
    const response = await Client.create(entity, {
      transaction: transaction,
    }); //to create client and project
    // console.log(response)
    return response;
  }
  async updateOne(
    entity: any,
    transaction: any,
  ): Promise<IClients | undefined> {
    // throw new Error('Method not implemented.');
    const [affectedRowCount, affectedRows] = await Client.update(
      { projects: entity?.projectsOfClient },
      {
        where: {
          client: entity?.client,
          clientStatus: clientStatus.ACTIVE,
        },
        transaction: transaction,
      },
    );
    if (affectedRowCount == 0) {
      return undefined;
    } else {
      return affectedRows;
    }
  }
  delete(entity: IClients): IClients {
    throw new Error('Method not implemented.');
  }
  // async addProjectToClient(project: string, client: string): Promise<IClients> {
  //   let projectsOfClient = await Client.findOne({
  //     where: { client },
  //     attributes: ['projects'],
  //   });
  //   if (!projectsOfClient.includes(project)) {
  //     projectsOfClient.push(project);
  //     await Client.update();
  //   }

  //   return projectsOfClient;
  // }

  // async addProjectToClient(project: string, client: string): Promise<IClients> {
  //   //to add a project if it is not in Clients

  // }
  async getAllProjectsOfClient(client: string): Promise<IClients | undefined> {
    const data = await Client.findOne({
      where: { client, clientStatus: clientStatus.ACTIVE },
      attributes: ['projects'],
    });
    return data;
  }

  async findAllWithSearchQuery(where: any) {
    return Client.findAll({
      where: {
        ...where,
      },
      order: [['client', 'ASC']],
    });
  }

  async findClients(where: any, attributes: Array<string>) {
    const clients = await Client.findAll({
      where: {
        ...where,
      },
      attributes: [...attributes, 'client'],
      order: [['client', 'ASC']],
      raw: true,
    });
    return clients.map((item: any) => item.client);
  }
}

export default ClientRepository;
