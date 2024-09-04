'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add referredBy column in candidate and application
    await queryInterface.addColumn('Candidates', 'referredBy', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Applications', 'referredBy', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // remove referredBy column in candidate and application
    await queryInterface.removeColumn('Candidates', 'referredBy');
    await queryInterface.removeColumn('Applications', 'referredBy');
  },
};
