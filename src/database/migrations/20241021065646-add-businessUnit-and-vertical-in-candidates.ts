'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add vertical column
    await queryInterface.addColumn('Candidates', 'businessUnit', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Candidates', 'vertical', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },
  down: async (queryInterface: any, Sequelize: any) => {
    // Remove vertical column
    await queryInterface.removeColumn('Candidates', 'businessUnit');
    await queryInterface.removeColumn('Candidates', 'vertical');
  },
};
