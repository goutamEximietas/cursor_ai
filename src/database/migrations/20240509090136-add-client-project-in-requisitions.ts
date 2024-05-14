'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add client column
    await queryInterface.addColumn('Requisitions', 'client', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    //add project column
    await queryInterface.addColumn('Requisitions', 'project', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    //add foreign key constraints
    await queryInterface.addConstraint('Requisitions', {
      fields: ['client'],
      type: 'foreign key',
      name: 'fk_client_requisitions',
      references: {
        // Reference to client table
        table: 'Clients',
        field: 'client',
      },
      onDelete: 'CASCADE',
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
      //remove foreign key constraints
      await queryInterface.removeConstraint(
        'Requisitions',
        'fk_client_requisitions',
      );
      // Remove client column
      await queryInterface.removeColumn('Requisitions', 'client');
      // Remove project column
      await queryInterface.removeColumn('Requisitions', 'project');
  },
};
