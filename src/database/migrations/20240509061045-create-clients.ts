'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('Clients', {
      client: {
        type: Sequelize.STRING,
        primaryKey: true,
      },
      projects: {
        type: Sequelize.ARRAY(Sequelize.STRING),
        allowNull: true,
      },
      clientStatus: {
        type: Sequelize.ENUM('ACTIVE', 'INACTIVE'),
      },
    });
  },
  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.dropTable('Clients');
  },
};
