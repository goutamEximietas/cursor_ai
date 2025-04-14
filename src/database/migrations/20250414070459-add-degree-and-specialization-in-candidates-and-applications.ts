'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add degree column
    await queryInterface.addColumn('Candidates', 'degree', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Applications', 'degree', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    // Add specialization column
    await queryInterface.addColumn('Candidates', 'specialization', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Applications', 'specialization', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove degree column
    await queryInterface.removeColumn('Candidates', 'degree');
    await queryInterface.removeColumn('Applications', 'degree');
    // Remove specialization column
    await queryInterface.removeColumn('Candidates', 'specialization');
    await queryInterface.removeColumn('Applications', 'specialization');
  },
};
