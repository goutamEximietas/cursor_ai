'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Change terminationReason column from STRING to TEXT
    await queryInterface.changeColumn('Requisitions', 'terminationReason', {
      type: Sequelize.TEXT,
      allowNull: true,
      defaultValue: null,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Revert terminationReason column back to STRING
    await queryInterface.changeColumn('Requisitions', 'terminationReason', {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
    });
  },
};
