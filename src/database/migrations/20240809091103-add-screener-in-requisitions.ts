'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add screeners column
    await queryInterface.addColumn('Requisitions', 'screeners', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: false,
      defaultValue: [],
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove screeners column
    await queryInterface.removeColumn('Requisitions', 'screeners');
  },
};
